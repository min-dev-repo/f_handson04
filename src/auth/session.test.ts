import { afterEach, describe, expect, it, vi } from "vitest";

import { InvalidSessionError, SESSION_TIMEOUT_MS, isSessionValid } from "./session.js";

const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);
const MINUTE = 60 * 1000;
const MAX_DATE_MS = 8.64e15;

describe("isSessionValid", () => {
  it("uses a 30-minute timeout", () => {
    expect(SESSION_TIMEOUT_MS).toBe(1_800_000);
  });

  describe("active sessions", () => {
    it.each([
      ["0 ms", 0],
      ["1 ms", 1],
      ["15 min", 15 * MINUTE],
      ["29:59.999", SESSION_TIMEOUT_MS - 1],
    ])("returns true when idle for %s", (_label, elapsed) => {
      expect(isSessionValid({ lastActivityAt: NOW - elapsed }, NOW)).toBe(true);
    });

    it("accepts Date values for lastActivityAt and now in any combination", () => {
      const last = NOW - 10 * MINUTE;
      expect(isSessionValid({ lastActivityAt: new Date(last) }, NOW)).toBe(true);
      expect(isSessionValid({ lastActivityAt: last }, new Date(NOW))).toBe(true);
      expect(isSessionValid({ lastActivityAt: new Date(last) }, new Date(NOW))).toBe(true);
    });

    it("accepts timestamps at the edges of the Date range", () => {
      expect(isSessionValid({ lastActivityAt: MAX_DATE_MS }, MAX_DATE_MS)).toBe(true);
      expect(isSessionValid({ lastActivityAt: new Date(MAX_DATE_MS) }, MAX_DATE_MS)).toBe(true);
      expect(isSessionValid({ lastActivityAt: -MAX_DATE_MS }, -MAX_DATE_MS)).toBe(true);
    });
  });

  describe("expired sessions", () => {
    it.each([
      ["exactly 30:00", SESSION_TIMEOUT_MS],
      ["30:00.001", SESSION_TIMEOUT_MS + 1],
      ["1 hour", 60 * MINUTE],
    ])("returns false when idle for %s", (_label, elapsed) => {
      expect(isSessionValid({ lastActivityAt: NOW - elapsed }, NOW)).toBe(false);
      expect(isSessionValid({ lastActivityAt: new Date(NOW - elapsed) }, new Date(NOW))).toBe(false);
    });

    it("returns false for the Unix epoch and other very old timestamps", () => {
      expect(isSessionValid({ lastActivityAt: 0 }, NOW)).toBe(false);
      expect(isSessionValid({ lastActivityAt: -MAX_DATE_MS }, NOW)).toBe(false);
    });
  });

  describe("default now", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("uses the current system time when now is omitted", () => {
      vi.useFakeTimers();
      vi.setSystemTime(NOW);
      expect(isSessionValid({ lastActivityAt: NOW - (SESSION_TIMEOUT_MS - 1) })).toBe(true);
      expect(isSessionValid({ lastActivityAt: NOW - SESSION_TIMEOUT_MS })).toBe(false);

      vi.setSystemTime(NOW + SESSION_TIMEOUT_MS);
      expect(isSessionValid({ lastActivityAt: NOW })).toBe(false);
    });
  });

  describe("malformed session", () => {
    it.each([
      ["null", null],
      ["undefined", undefined],
      ["a number", 42],
      ["a string", "session"],
      ["an array", []],
      ["a function", () => NOW],
    ])("throws InvalidSessionError for %s", (_label, session) => {
      expect(() => isSessionValid(session, NOW)).toThrow(InvalidSessionError);
      expect(() => isSessionValid(session, NOW)).toThrow("Invalid session: expected an object");
    });

    it("throws when lastActivityAt is missing", () => {
      expect(() => isSessionValid({}, NOW)).toThrow(InvalidSessionError);
      expect(() => isSessionValid({}, NOW)).toThrow("Invalid session: missing lastActivityAt");
      expect(() => isSessionValid({ lastactivityat: NOW }, NOW)).toThrow("missing lastActivityAt");
    });

    it("throws when lastActivityAt is only inherited from the prototype", () => {
      const session: unknown = Object.create({ lastActivityAt: NOW });
      expect(() => isSessionValid(session, NOW)).toThrow(InvalidSessionError);
      expect(() => isSessionValid(session, NOW)).toThrow("Invalid session: missing lastActivityAt");
    });

    it("ignores a polluted Object.prototype.lastActivityAt", () => {
      Object.defineProperty(Object.prototype, "lastActivityAt", {
        value: NOW,
        configurable: true,
        writable: true,
      });
      try {
        expect(() => isSessionValid({}, NOW)).toThrow("Invalid session: missing lastActivityAt");
        expect(isSessionValid({ lastActivityAt: NOW - SESSION_TIMEOUT_MS }, NOW)).toBe(false);
      } finally {
        Reflect.deleteProperty(Object.prototype, "lastActivityAt");
      }
    });

    it.each([
      ["undefined", undefined],
      ["null", null],
      ["NaN", Number.NaN],
      ["Infinity", Number.POSITIVE_INFINITY],
      ["-Infinity", Number.NEGATIVE_INFINITY],
      ["above the maximum Date", MAX_DATE_MS + 1],
      ["below the minimum Date", -MAX_DATE_MS - 1],
      ["1e300", 1e300],
      ["-1e20", -1e20],
      ["an invalid Date", new Date("invalid")],
      ["an ISO string", new Date(NOW).toISOString()],
      ["a numeric string", String(NOW)],
      ["an empty string", ""],
      ["a whitespace string", " \t\n"],
      ["a boolean", true],
      ["a bigint", BigInt(NOW)],
      ["an object", {}],
    ])("throws InvalidSessionError when lastActivityAt is %s", (_label, lastActivityAt) => {
      expect(() => isSessionValid({ lastActivityAt }, NOW)).toThrow(InvalidSessionError);
      expect(() => isSessionValid({ lastActivityAt }, NOW)).toThrow(
        "lastActivityAt must be epoch ms within the Date range or a valid Date",
      );
    });

    it("throws when lastActivityAt is in the future", () => {
      expect(() => isSessionValid({ lastActivityAt: NOW + 1 }, NOW)).toThrow(InvalidSessionError);
      expect(() => isSessionValid({ lastActivityAt: new Date(NOW + MINUTE) }, NOW)).toThrow(
        "Invalid session: lastActivityAt is in the future",
      );
    });

    it("throws an error that is a TypeError named InvalidSessionError", () => {
      let caught: unknown;
      try {
        isSessionValid(null, NOW);
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(InvalidSessionError);
      expect(caught).toBeInstanceOf(TypeError);
      expect((caught as Error).name).toBe("InvalidSessionError");
    });
  });

  describe("invalid now", () => {
    it.each([
      ["NaN", Number.NaN],
      ["Infinity", Number.POSITIVE_INFINITY],
      ["-Infinity", Number.NEGATIVE_INFINITY],
      ["above the maximum Date", MAX_DATE_MS + 1],
      ["below the minimum Date", -MAX_DATE_MS - 1],
      ["1e300", 1e300],
      ["an invalid Date", new Date("invalid")],
    ])("throws RangeError when now is %s", (_label, now) => {
      expect(() => isSessionValid({ lastActivityAt: NOW }, now)).toThrow(RangeError);
      expect(() => isSessionValid({ lastActivityAt: NOW }, now)).toThrow("Invalid current time");
    });

    it("rejects huge values instead of losing the idle time to rounding", () => {
      expect(() => isSessionValid({ lastActivityAt: 1e300 }, 1e300 + 1e9)).toThrow(RangeError);
    });

    it("checks now before the session", () => {
      expect(() => isSessionValid(null, Number.NaN)).toThrow(RangeError);
    });
  });

  describe("purity", () => {
    it("returns the same result on repeated calls and does not mutate the session", () => {
      const lastActivityAt = new Date(NOW - 5 * MINUTE);
      const session = Object.freeze({ lastActivityAt });
      const results = Array.from({ length: 3 }, () => isSessionValid(session, NOW));
      expect(results).toEqual([true, true, true]);
      expect(session.lastActivityAt.getTime()).toBe(NOW - 5 * MINUTE);
    });
  });
});

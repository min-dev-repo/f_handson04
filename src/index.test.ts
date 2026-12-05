import { describe, expect, it } from "vitest";

import { DEFAULT_PORT, parsePort } from "./index.js";

describe("parsePort", () => {
  describe("missing or blank input", () => {
    it("returns DEFAULT_PORT (3000) when value is undefined", () => {
      expect(DEFAULT_PORT).toBe(3000);
      expect(parsePort(undefined)).toBe(DEFAULT_PORT);
    });

    it.each(["", " ", "\t\n  "])("returns the fallback for blank value %j", (value) => {
      expect(parsePort(value)).toBe(DEFAULT_PORT);
    });

    it("uses a custom fallback when one is provided", () => {
      expect(parsePort(undefined, 8080)).toBe(8080);
      expect(parsePort("", 4000)).toBe(4000);
    });

    it("ignores the fallback when a valid value is provided", () => {
      expect(parsePort("5000", 8080)).toBe(5000);
    });
  });

  describe("valid ports", () => {
    it.each([
      ["1", 1],
      ["80", 80],
      ["8080", 8080],
      ["65535", 65535],
    ])("parses %j as %d", (value, expected) => {
      expect(parsePort(value)).toBe(expected);
    });

    it("accepts surrounding whitespace", () => {
      expect(parsePort(" 8080 ")).toBe(8080);
      expect(parsePort("\t443\n")).toBe(443);
    });
  });

  describe("out-of-range ports", () => {
    it.each(["0", "-1", "65536", "99999999999999999999"])("rejects %j", (value) => {
      expect(() => parsePort(value)).toThrow(RangeError);
    });
  });

  describe("malformed input", () => {
    it.each(["abc", "80.5", "80abc", "NaN", "Infinity", "８０８０"])("rejects %j", (value) => {
      expect(() => parsePort(value)).toThrow(RangeError);
    });

    it("includes the original value in the error message", () => {
      expect(() => parsePort("abc")).toThrow('Invalid port: "abc"');
    });

    it("does not fall back when the value is invalid", () => {
      expect(() => parsePort("abc", 8080)).toThrow(RangeError);
    });
  });
});

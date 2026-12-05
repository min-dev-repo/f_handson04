export const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

// ECMAScript Date range. Larger values are not valid times, and near 1e300 adding minutes no longer changes the number.
const MAX_DATE_MS = 8.64e15;

export interface Session {
  lastActivityAt: number | Date;
}

export class InvalidSessionError extends TypeError {
  override name = "InvalidSessionError";
}

function isTimestamp(value: unknown): value is number | Date {
  if (typeof value === "number") {
    return Math.abs(value) <= MAX_DATE_MS;
  }
  return value instanceof Date && Number.isFinite(value.getTime());
}

function toEpochMs(value: number | Date): number {
  return typeof value === "number" ? value : value.getTime();
}

function assertSession(value: unknown): asserts value is Session {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new InvalidSessionError("Invalid session: expected an object");
  }
  // An own-property check keeps inherited or prototype-polluted values from passing as session data.
  if (!Object.hasOwn(value, "lastActivityAt")) {
    throw new InvalidSessionError("Invalid session: missing lastActivityAt");
  }
  const { lastActivityAt } = value as { lastActivityAt: unknown };
  if (!isTimestamp(lastActivityAt)) {
    throw new InvalidSessionError(
      "Invalid session: lastActivityAt must be epoch ms within the Date range or a valid Date",
    );
  }
}

export function isSessionValid(session: unknown, now: number | Date = Date.now()): boolean {
  if (!isTimestamp(now)) {
    throw new RangeError("Invalid current time: expected epoch ms within the Date range or a valid Date");
  }
  const nowMs = toEpochMs(now);
  assertSession(session);
  const lastActivityMs = toEpochMs(session.lastActivityAt);
  // A future timestamp indicates tampering or clock skew, so it is rejected rather than treated as fresh.
  if (lastActivityMs > nowMs) {
    throw new InvalidSessionError("Invalid session: lastActivityAt is in the future");
  }
  return nowMs - lastActivityMs < SESSION_TIMEOUT_MS;
}

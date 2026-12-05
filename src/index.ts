export const DEFAULT_PORT = 3000;

export function parsePort(value: string | undefined, fallback: number = DEFAULT_PORT): number {
  if (value === undefined || value.trim() === "") {
    return fallback;
  }
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new RangeError(`Invalid port: "${value}"`);
  }
  return port;
}

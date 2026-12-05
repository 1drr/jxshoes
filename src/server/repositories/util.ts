/** Small shared utilities for the D1 repository implementations. */
import { subtle } from "../d1/client";

export const uuid = (): string => globalThis.crypto.randomUUID();

export const hex = (buf: ArrayBuffer | Uint8Array): string => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
};

export const randomHex = (byteLength: number): string =>
  hex(globalThis.crypto.getRandomValues(new Uint8Array(byteLength)));

/** SHA-256 hex digest of a UTF-8 string (session tokens, phone guards). */
export async function sha256Hex(input: string): Promise<string> {
  const digest = await subtle().digest("SHA-256", new TextEncoder().encode(input));
  return hex(digest);
}

/** Constant-time-ish equality for two hex digests (equal length). */
export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

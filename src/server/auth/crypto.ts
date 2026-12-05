/**
 * WebCrypto primitives for the G2 auth + TOTP subsystems.
 *
 * - PBKDF2-SHA256 password hashing with per-user random salt. Iterations
 *   are tuned for the Workers CPU budget (measured ~40-60ms per verify on
 *   the platform; matches the engine's vault PIN cost) and stored per-user
 *   so future retunes can migrate users transparently.
 * - AES-256-GCM helpers (same envelope as the vault: base64(iv(12B) ||
 *   ciphertext || tag(16B))) for TOTP secrets at rest.
 */
import { hex, timingSafeEqualHex } from "../repositories/util";
import { subtle } from "../d1/client";

export const PASSWORD_ITERATIONS = 100_000;

export async function pbkdf2(
  password: string,
  saltHex: string,
  iterations: number,
  byteLength: number,
): Promise<string> {
  const key = await subtle().importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const salt = Uint8Array.from(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));
  const bits = await subtle().deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as unknown as BufferSource, iterations },
    key,
    byteLength * 8,
  );
  return hex(bits);
}

export async function hashPassword(
  password: string,
  saltHex?: string,
  iterations: number = PASSWORD_ITERATIONS,
): Promise<{ hash: string; salt: string; iterations: number }> {
  const salt = saltHex ?? hex(globalThis.crypto.getRandomValues(new Uint8Array(16)));
  const hash = await pbkdf2(password, salt, iterations, 32);
  return { hash, salt, iterations };
}

/** Constant-time password verification against a stored hex hash. */
export async function verifyPassword(
  password: string,
  saltHex: string,
  expectedHash: string,
  iterations: number,
): Promise<boolean> {
  const actual = await pbkdf2(password, saltHex, iterations, 32);
  return timingSafeEqualHex(actual, expectedHash);
}

// ── AES-256-GCM (TOTP secrets at rest; key = VAULT_ENCRYPTION_KEY) ────────

const b64 = (buf: ArrayBuffer | Uint8Array): string => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};
const unb64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function vaultKey(secretB64: string): Promise<CryptoKey> {
  const raw = unb64(secretB64);
  if (raw.length !== 32) throw new Error("VAULT_ENCRYPTION_KEY must be base64 of 32 bytes");
  return subtle().importKey("raw", raw as unknown as BufferSource, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function encryptSecret(plaintext: string, keyB64: string): Promise<string> {
  const key = await vaultKey(keyB64);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle().encrypt(
    { name: "AES-GCM", iv: iv as unknown as BufferSource },
    key,
    new TextEncoder().encode(plaintext),
  );
  const out = new Uint8Array(12 + ct.byteLength);
  out.set(iv, 0);
  out.set(new Uint8Array(ct), 12);
  return b64(out);
}

export async function decryptSecret(envelope: string, keyB64: string): Promise<string> {
  const key = await vaultKey(keyB64);
  const raw = unb64(envelope);
  const iv = raw.slice(0, 12);
  const ct = raw.slice(12);
  const pt = await subtle().decrypt(
    { name: "AES-GCM", iv: iv as unknown as BufferSource },
    key,
    ct as unknown as BufferSource,
  );
  return new TextDecoder().decode(pt);
}

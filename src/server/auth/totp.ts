/**
 * TOTP (RFC 6238) — optional second factor for admin accounts.
 * SHA-1 HMAC (the RFC algorithm), 30s step, ±1 step tolerance, 6 digits.
 * Secrets are stored encrypted (AES-256-GCM under VAULT_ENCRYPTION_KEY).
 */
import { hex } from "../repositories/util";
import { subtle } from "../d1/client";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateTotpSecret(byteLength = 20): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(byteLength));
  let bits = 0;
  let value = 0;
  let output = "";
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      output += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += B32[(value << (5 - bits)) & 31];
  return output;
}

function b32decode(secret: string): Uint8Array {
  const clean = secret.replace(/=+$/, "").toUpperCase().replace(/\s/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx < 0) throw new Error("Invalid base32 character");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Uint8Array.from(out);
}

async function hmacSha1(key: Uint8Array, message: Uint8Array): Promise<string> {
  const cryptoKey = await subtle().importKey(
    "raw",
    key as unknown as BufferSource,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const sig = await subtle().sign("HMAC", cryptoKey, message as unknown as BufferSource);
  return hex(sig);
}

function counterBytes(counter: number): Uint8Array {
  const out = new Uint8Array(8);
  let c = counter;
  for (let i = 7; i >= 0; i--) {
    out[i] = c & 0xff;
    c = Math.floor(c / 256);
  }
  return out;
}

export async function totpCode(secret: string, timestampMs: number): Promise<string> {
  const counter = Math.floor(timestampMs / 30_000);
  const key = b32decode(secret);
  const mac = await hmacSha1(key, counterBytes(counter));
  const macBytes = mac.match(/.{2}/g)!.map((h) => parseInt(h, 16));
  const offset = macBytes[19] & 0x0f;
  const bin =
    ((macBytes[offset] & 0x7f) << 24) |
    ((macBytes[offset + 1] & 0xff) << 16) |
    ((macBytes[offset + 2] & 0xff) << 8) |
    (macBytes[offset + 3] & 0xff);
  return String(bin % 1_000_000).padStart(6, "0");
}

/** Verify with ±1 step drift tolerance (uses constant-time digit compare). */
export async function verifyTotp(secret: string, code: string): Promise<boolean> {
  const clean = (code ?? "").replace(/\D/g, "");
  if (clean.length !== 6) return false;
  const now = Date.now();
  for (const drift of [-1, 0, 1]) {
    const expected = await totpCode(secret, now + drift * 30_000);
    if (timingSafeEq(expected, clean)) return true;
  }
  return false;
}

function timingSafeEq(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** otpauth:// URL for authenticator app enrollment. */
export function otpauthUrl(secret: string, email: string, issuer = "JxShoes"): string {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

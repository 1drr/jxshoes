// Server-only encrypted credential vault for payment gateways & couriers.
//
// SECURITY MODEL
//   • Credentials live in the D1 "meghro-ops" database, AES-256-GCM encrypted
//     at rest with VAULT_ENCRYPTION_KEY (base64 of 32 random bytes) injected as
//     a Worker secret — the key is never stored in or near the database.
//   • The admin master PIN is never stored either: only a PBKDF2-SHA256 hash
//     (100k iterations) plus a per-PIN random salt live in vault_meta.
//   • Unlock is a signed TTL token (HMAC-SHA256 with the same vault key) that
//     the client must echo back on writes; it expires server-side.
//   • This module is pure crypto + policy: no Next.js imports, no framework
//     globals — only Web Crypto (globalThis.crypto), so it also runs under
//     `bun test`. D1 access stays in the route handlers.
//
// SERVER-ONLY: import this from route handlers only, never from client code.

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */

const VAULT_KEY_BYTES = 32; // AES-256
const IV_BYTES = 12; // GCM recommended nonce length
const PBKDF2_ITERATIONS = 100_000;
const PIN_HASH_BYTES = 32; // SHA-256 output
const PIN_SALT_BYTES = 16; // random hex salt, stored in vault_meta
const UNLOCK_TOKEN_TTL_MINUTES = 15;
export const MAX_FIELD_VALUE_LENGTH = 600;

/** Error thrown when the server is missing/has a malformed vault key. */
export class VaultConfigError extends Error {
  constructor(message = "Vault encryption key (VAULT_ENCRYPTION_KEY) is not configured on this server.") {
    super(message);
    this.name = "VaultConfigError";
  }
}

let cachedKeyBytes: Uint8Array<ArrayBuffer> | null = null;

/**
 * Base64-decodes process.env.VAULT_ENCRYPTION_KEY into raw 32 key bytes.
 * Throws VaultConfigError when missing or malformed — route handlers turn
 * that into a clean 503. Called per operation (cheap) so tests can set the
 * env var at runtime and Workers picks up the secret on every isolate.
 */
export function getVaultKey(): Uint8Array<ArrayBuffer> {
  if (cachedKeyBytes) return cachedKeyBytes;
  const raw = process.env.VAULT_ENCRYPTION_KEY;
  if (!raw) throw new VaultConfigError();
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = b64decode(raw);
  } catch {
    throw new VaultConfigError("VAULT_ENCRYPTION_KEY is not valid base64.");
  }
  if (bytes.length !== VAULT_KEY_BYTES) {
    throw new VaultConfigError(
      `VAULT_ENCRYPTION_KEY must decode to exactly ${VAULT_KEY_BYTES} bytes (got ${bytes.length}).`,
    );
  }
  cachedKeyBytes = bytes;
  return bytes;
}

/** Test hook — drops the cached key so a new env value takes effect. */
export function resetVaultKeyCache(): void {
  cachedKeyBytes = null;
}

/* ------------------------------------------------------------------ */
/* base64 / hex helpers (Workers + Bun compatible, no Buffer)          */
/* ------------------------------------------------------------------ */

function b64decode(value: string): Uint8Array<ArrayBuffer> {
  const bin = atob(value);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function b64encode(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function b64urlEncode(bytes: Uint8Array): string {
  return b64encode(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  if (hex.length % 2 !== 0) throw new Error("Malformed hex string.");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(out[i])) throw new Error("Malformed hex string.");
  }
  return out;
}

/** Length-independent string comparison (hashes are equal-length anyway). */
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ------------------------------------------------------------------ */
/* AES-256-GCM field encryption                                        */
/* ------------------------------------------------------------------ */

async function importAesKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", getVaultKey(), { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

/**
 * Encrypts a plaintext field value. Output layout: base64(iv(12B) || ciphertext || tag(16B)) —
 * Web Crypto appends the GCM tag to the ciphertext, so one concat suffices.
 */
export async function encryptField(plaintext: string): Promise<string> {
  const key = await importAesKey();
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plaintext),
  );
  const packed = new Uint8Array(IV_BYTES + ciphertext.byteLength);
  packed.set(iv, 0);
  packed.set(new Uint8Array(ciphertext), IV_BYTES);
  return b64encode(packed);
}

/** Decrypts a value produced by encryptField. Throws on tamper/wrong key. */
export async function decryptField(encoded: string): Promise<string> {
  const packed = b64decode(encoded);
  if (packed.length <= IV_BYTES) throw new Error("Malformed vault payload (too short).");
  const iv = packed.slice(0, IV_BYTES);
  const ciphertext = packed.slice(IV_BYTES);
  const key = await importAesKey();
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  return new TextDecoder().decode(plaintext);
}

/* ------------------------------------------------------------------ */
/* Master PIN hashing (PBKDF2-SHA256)                                  */
/* ------------------------------------------------------------------ */

/** Generates a fresh random salt (hex) for a new PIN hash. */
export async function generatePinSalt(): Promise<string> {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(PIN_SALT_BYTES)));
}

/** Derives the 32-byte hex hash for a PIN + salt. Deterministic. */
export async function hashPin(pin: string, salt: string): Promise<string> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: hexToBytes(salt), iterations: PBKDF2_ITERATIONS },
    baseKey,
    PIN_HASH_BYTES * 8,
  );
  return bytesToHex(new Uint8Array(bits));
}

/** Constant-time PIN verification against a stored hash + salt. */
export async function verifyPin(pin: string, salt: string, expectedHash: string): Promise<boolean> {
  if (!salt || !expectedHash) return false;
  const actual = await hashPin(pin, salt);
  return constantTimeEqual(actual, expectedHash);
}

/* ------------------------------------------------------------------ */
/* Unlock TTL tokens (HMAC-SHA256 with the vault key)                  */
/* ------------------------------------------------------------------ */

async function importHmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", getVaultKey(), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

/**
 * Signs a time-limited unlock token: `unlock:<expiryEpochMs>.<hmacBase64url>`.
 * Default TTL 15 minutes. Expires server-side — no session state needed.
 */
export async function signUnlockTtl(minutes: number = UNLOCK_TOKEN_TTL_MINUTES): Promise<string> {
  const payload = `unlock:${Date.now() + Math.max(0, minutes) * 60_000}`;
  const key = await importHmacKey();
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return `${payload}.${b64urlEncode(new Uint8Array(sig))}`;
}

/** Verifies signature + expiry of an unlock token. Never throws. */
export async function verifyUnlockToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const sigPart = token.slice(dot + 1);
  if (!payload.startsWith("unlock:")) return false;
  const expiry = Number(payload.slice("unlock:".length));
  if (!Number.isFinite(expiry) || Date.now() > expiry) return false;
  try {
    const key = await importHmacKey();
    const sig = b64decode(sigPart.replace(/-/g, "+").replace(/_/g, "/"));
    return await crypto.subtle.verify(
      "HMAC",
      key,
      sig,
      new TextEncoder().encode(payload),
    );
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Scope & field policy                                                */
/* ------------------------------------------------------------------ */

/** Whitelisted fields per payment gateway id. `cod_engine` needs none. */
export const PAYMENT_FIELDS: Readonly<Record<string, readonly string[]>> = {
  bkash_direct: ["appKey", "appSecret", "username", "callbackUrl", "mode"],
  nagad_direct: ["appKey", "appSecret", "callbackUrl", "mode"],
  sslcommerz: ["appKey", "appSecret", "callbackUrl", "mode"],
  cod_engine: [],
};

/** Whitelisted fields per courier service id. */
export const COURIER_FIELDS: Readonly<Record<string, readonly string[]>> = {
  steadfast: ["apiKey", "secretKey", "storeId", "webhookUrl", "autoDispatch"],
  pathao: ["apiKey", "secretKey", "storeId", "webhookUrl", "autoDispatch"],
  redx: ["apiKey", "secretKey", "storeId", "webhookUrl", "autoDispatch"],
  paperfly: ["apiKey", "secretKey", "storeId", "webhookUrl", "autoDispatch"],
};

/** Resolves `payment:<id>` / `courier:<id>` to its field whitelist (null = unknown scope). */
export function resolveScopeFields(scope: string): readonly string[] | null {
  const sep = scope.indexOf(":");
  if (sep <= 0) return null;
  const kind = scope.slice(0, sep);
  const id = scope.slice(sep + 1);
  if (kind === "payment" && Object.prototype.hasOwnProperty.call(PAYMENT_FIELDS, id)) {
    return PAYMENT_FIELDS[id];
  }
  if (kind === "courier" && Object.prototype.hasOwnProperty.call(COURIER_FIELDS, id)) {
    return COURIER_FIELDS[id];
  }
  return null;
}

/** Key/secret-like fields — masked in API responses, never echoed in clear. */
const MASKED_FIELDS = new Set(["appKey", "appSecret", "apiKey", "secretKey", "password"]);

/** Fields that indicate a scope has real credentials configured. */
const CREDENTIAL_FIELDS = new Set(["appKey", "appSecret", "username", "apiKey", "secretKey", "storeId"]);

/** Non-secret fields always overwritten on save (empty string clears them). */
const ALWAYS_OVERWRITE_FIELDS = new Set(["mode", "autoDispatch", "webhookUrl"]);

const ALLOWED_MODES = new Set(["production", "sandbox"]);

export function isMaskedField(field: string): boolean {
  return MASKED_FIELDS.has(field);
}

export function isCredentialField(field: string): boolean {
  return CREDENTIAL_FIELDS.has(field);
}

export function isAlwaysOverwriteField(field: string): boolean {
  return ALWAYS_OVERWRITE_FIELDS.has(field);
}

/**
 * Masks a plaintext value for display: keeps the last 4 chars when the value
 * is ≥ 8 chars, otherwise a fixed bullet run. Empty values stay empty.
 */
export function mask(value: string): string {
  if (!value) return "";
  return value.length >= 8 ? `••••${value.slice(-4)}` : "••••";
}

/**
 * Normalizes an incoming field value to its storage string.
 * Booleans (autoDispatch) become "true"/"false"; anything non-scalar → null.
 * Returns null when the value is invalid (caller responds 400).
 */
export function toStorageValue(field: string, value: unknown): string | null {
  if (typeof value === "boolean") {
    return field === "autoDispatch" ? (value ? "true" : "false") : null;
  }
  if (typeof value !== "string") return null;
  if (field === "mode" && !ALLOWED_MODES.has(value)) return null;
  return value;
}

/**
 * Shapes a decrypted storage value for the API response: booleans for
 * autoDispatch, plain strings otherwise (masking is applied by the caller
 * via isMaskedField + mask so plaintext never leaves the server).
 */
export function fromStorageValue(field: string, value: string): string | boolean {
  if (field === "autoDispatch") return value === "true";
  return value;
}

/** True when a scope has at least one non-empty credential field stored. */
export function scopeIsConfigured(
  fields: readonly string[],
  storedPlain: Readonly<Record<string, string>>,
): boolean {
  const credentialFields = fields.filter((f) => CREDENTIAL_FIELDS.has(f));
  // Scopes with no credential fields at all (e.g. COD) need nothing stored.
  if (credentialFields.length === 0) return true;
  return credentialFields.some((f) => (storedPlain[f] ?? "") !== "");
}

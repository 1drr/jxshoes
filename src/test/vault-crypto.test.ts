// Vault crypto tests — run ONLY this file: `bun test src/test/vault-crypto.test.ts`
// (the repo has known-dead legacy tests elsewhere; never run the full suite).
import { beforeAll, describe, expect, it } from "bun:test";
import {
  COURIER_FIELDS,
  PAYMENT_FIELDS,
  decryptField,
  encryptField,
  generatePinSalt,
  hashPin,
  mask,
  resolveScopeFields,
  resetVaultKeyCache,
  scopeIsConfigured,
  signUnlockTtl,
  toStorageValue,
  verifyPin,
  verifyUnlockToken,
} from "../lib/vault.server";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function randomKeyB64(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

const KEY_A = randomKeyB64();
const KEY_B = randomKeyB64();

beforeAll(() => {
  process.env.VAULT_ENCRYPTION_KEY = KEY_A;
  resetVaultKeyCache();
});

describe("AES-256-GCM field encryption", () => {
  it("round-trips plaintext through encryptField/decryptField", async () => {
    const cases = [
      "bkash_live_secret_9f8e7d6c",
      "unicode ✓ पेराबीল ✓_مفتاح",
      "x".repeat(600), // max allowed field length
      "tiny",
    ];
    for (const plaintext of cases) {
      const enc = await encryptField(plaintext);
      expect(enc).not.toContain(plaintext); // never store/emit plaintext
      expect(await decryptField(enc)).toBe(plaintext);
    }
  });

  it("produces a distinct IV (and thus ciphertext) per call", async () => {
    const a = await encryptField("same-input");
    const b = await encryptField("same-input");
    expect(a).not.toBe(b);
  });

  it("throws when the ciphertext is tampered with", async () => {
    const enc = await encryptField("tamper-me-please-123456");
    // Flip one byte inside the ciphertext region (after the 12-byte IV).
    const bin = atob(enc);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    bytes[bytes.length - 5] ^= 0xff;
    let re = "";
    for (const b of bytes) re += String.fromCharCode(b);
    const tampered = btoa(re);
    await expect(decryptField(tampered)).rejects.toThrow();
  });

  it("rejects malformed payloads", async () => {
    await expect(decryptField(btoa("short"))).rejects.toThrow();
  });

  it("fails to decrypt when the vault key differs", async () => {
    const enc = await encryptField("rotate-key-test");
    process.env.VAULT_ENCRYPTION_KEY = KEY_B;
    resetVaultKeyCache();
    await expect(decryptField(enc)).rejects.toThrow();
    process.env.VAULT_ENCRYPTION_KEY = KEY_A;
    resetVaultKeyCache();
    expect(await decryptField(enc)).toBe("rotate-key-test");
  });
});

describe("unlock TTL tokens", () => {
  it("signs and verifies a fresh token", async () => {
    const token = await signUnlockTtl(15);
    expect(token.startsWith("unlock:")).toBe(true);
    expect(await verifyUnlockToken(token)).toBe(true);
  });

  it("rejects a tampered signature", async () => {
    const token = await signUnlockTtl(15);
    const tampered = `${token.slice(0, -4)}AAAA`;
    expect(await verifyUnlockToken(tampered)).toBe(false);
  });

  it("rejects an expired token (0-minute TTL + tick)", async () => {
    const token = await signUnlockTtl(0);
    await sleep(10); // guarantee the clock has moved past the expiry
    expect(await verifyUnlockToken(token)).toBe(false);
  });

  it("rejects garbage tokens", async () => {
    expect(await verifyUnlockToken(undefined)).toBe(false);
    expect(await verifyUnlockToken("")).toBe(false);
    expect(await verifyUnlockToken("unlock:not-a-number.sig")).toBe(false);
    expect(await verifyUnlockToken("no-signature-here")).toBe(false);
    expect(await verifyUnlockToken("unlock:99999999999999")).toBe(false);
  });
});

describe("mask()", () => {
  it("keeps the last 4 chars for values ≥ 8 chars", () => {
    expect(mask("1234567890")).toBe("••••7890");
    expect(mask("12345678")).toBe("••••5678"); // exactly 8
    expect(mask("super-long-bkash-app-secret-key")).toBe("••••-key");
  });
  it("fully bullets short values and leaves empty values empty", () => {
    expect(mask("short")).toBe("••••");
    expect(mask("abc123")).toBe("••••");
    expect(mask("")).toBe("");
  });
});

describe("master PIN hashing (PBKDF2-SHA256)", () => {
  it("verifies the correct PIN and rejects a wrong one", async () => {
    const salt = await generatePinSalt();
    const hash = await hashPin("2026", salt);
    expect(salt).toMatch(/^[0-9a-f]{32}$/); // 16 random bytes, hex
    expect(hash).toMatch(/^[0-9a-f]{64}$/); // 32-byte SHA-256 output, hex
    expect(await verifyPin("2026", salt, hash)).toBe(true);
    expect(await verifyPin("2027", salt, hash)).toBe(false);
    expect(await verifyPin("2026", "", hash)).toBe(false);
  });

  it("produces different hashes for different salts (fresh salt per rotation)", async () => {
    const saltA = await generatePinSalt();
    const saltB = await generatePinSalt();
    expect(saltA).not.toBe(saltB);
    expect(await hashPin("jxshoes", saltA)).not.toBe(await hashPin("jxshoes", saltB));
  });
});

describe("scope & field policy", () => {
  it("resolves whitelisted scopes and rejects unknown ones", () => {
    expect(resolveScopeFields("payment:bkash_direct")).toEqual([
      "appKey",
      "appSecret",
      "username",
      "callbackUrl",
      "mode",
    ]);
    expect(resolveScopeFields("payment:cod_engine")).toEqual([]);
    expect(resolveScopeFields("courier:steadfast")).toEqual(COURIER_FIELDS.steadfast);
    expect(resolveScopeFields("payment:unknown_gw")).toBeNull();
    expect(resolveScopeFields("courier:unknown_co")).toBeNull();
    expect(resolveScopeFields("bank:hsbc")).toBeNull();
    expect(resolveScopeFields("garbage")).toBeNull();
  });

  it("reports configured only when a credential field is stored", () => {
    const gw = PAYMENT_FIELDS.bkash_direct;
    expect(scopeIsConfigured(gw, {})).toBe(false);
    expect(scopeIsConfigured(gw, { mode: "production", callbackUrl: "https://x" })).toBe(false);
    expect(scopeIsConfigured(gw, { appSecret: "s3cret" })).toBe(true);
    // Scopes without credential fields (COD) need nothing stored.
    expect(scopeIsConfigured(PAYMENT_FIELDS.cod_engine, {})).toBe(true);
  });

  it("normalizes storage values", () => {
    expect(toStorageValue("autoDispatch", true)).toBe("true");
    expect(toStorageValue("autoDispatch", false)).toBe("false");
    expect(toStorageValue("mode", "production")).toBe("production");
    expect(toStorageValue("mode", "h4x")).toBeNull();
    expect(toStorageValue("appKey", 42)).toBeNull();
  });
});

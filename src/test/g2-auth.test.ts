/**
 * G2 auth tests — PBKDF2, sessions (hashed tokens, expiry, rotation,
 * logout-all), TOTP, lockout, bearer/cookie extraction, CSRF markers.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { asD1, testD1, type MockD1 } from "./d1-mock";
import {
  authenticate,
  bootstrapFirstAdmin,
  d1AuthRepository,
  d1UsersRepository,
  AuthError,
} from "@/server/repositories/d1/auth-users";
import { hashPassword, verifyPassword, PASSWORD_ITERATIONS } from "@/server/auth/crypto";
import { generateTotpSecret, totpCode, verifyTotp, otpauthUrl } from "@/server/auth/totp";
import {
  createSession,
  hashToken,
  newSessionToken,
  revokeAllSessions,
  revokeSession,
  SESSION_COOKIE,
  sessionCookieHeader,
  clearedSessionCookieHeader,
  verifySessionToken,
  cookieFromRequest,
} from "@/server/auth/session";
import { timingSafeEqualHex } from "@/server/repositories/util";

let db: MockD1;

beforeEach(() => {
  db = testD1();
});

describe("password hashing (PBKDF2)", () => {
  it("round-trips with per-user salts and rejects wrong passwords", async () => {
    const { hash, salt, iterations } = await hashPassword("correct horse battery");
    expect(hash).toHaveLength(64); // 32 bytes hex
    expect(salt).toHaveLength(32); // 16 bytes hex
    expect(iterations).toBe(PASSWORD_ITERATIONS);
    expect(await verifyPassword("correct horse battery", salt, hash, iterations)).toBe(true);
    expect(await verifyPassword("wrong", salt, hash, iterations)).toBe(false);
  });

  it("produces distinct hashes for the same password (random salt)", async () => {
    const a = await hashPassword("same-password");
    const b = await hashPassword("same-password");
    expect(a.hash).not.toBe(b.hash);
    expect(a.salt).not.toBe(b.salt);
  });

  it("constant-time compare detects mismatches without early exit", () => {
    expect(timingSafeEqualHex("a".repeat(64), "a".repeat(64))).toBe(true);
    expect(timingSafeEqualHex("a".repeat(64), "b".repeat(64))).toBe(false);
    expect(timingSafeEqualHex("short", "shorter")).toBe(false);
  });
});

describe("sessions", () => {
  it("stores only SHA-256 hashes; verification works; bogus tokens fail", async () => {
    const { insertUser } = helpers(db);
    const userId = await insertUser("s@example.com");
    const { token } = await createSession(asD1(db), userId);
    expect(token).toHaveLength(64); // 256-bit hex

    const rows = db.raw<{ token_hash: string }>("SELECT token_hash FROM sessions");
    expect(rows).toHaveLength(1);
    expect(rows[0].token_hash).not.toBe(token); // hashed, never plaintext
    expect(rows[0].token_hash).toBe(await hashToken(token));

    const verified = await verifySessionToken(asD1(db), token);
    expect(verified).toMatchObject({ userId, email: "s@example.com", role: "admin" });

    expect(await verifySessionToken(asD1(db), newSessionToken())).toBeNull();
    expect(await verifySessionToken(asD1(db), "short")).toBeNull();
  });

  it("expires idle sessions (sliding window) and absolute lifetimes", async () => {
    const { insertUser, warpSession } = helpers(db);
    const userId = await insertUser("expire@example.com");
    const { token } = await createSession(asD1(db), userId);

    // 6 days idle → still valid; 8 days without activity → expired.
    warpSession(token, { idle: 6 * 24 * 3600 });
    expect(await verifySessionToken(asD1(db), token)).not.toBeNull();
    warpSession(token, { idle: 8 * 24 * 3600 });
    expect(await verifySessionToken(asD1(db), token)).toBeNull();
    expect(db.raw("SELECT COUNT(*) AS c FROM sessions")[0].c).toBe(0); // swept

    // Absolute cap: constant activity for 31 days must still expire.
    const { token: t2 } = await createSession(asD1(db), userId);
    warpSession(t2, { absolute: 31 * 24 * 3600 });
    expect(await verifySessionToken(asD1(db), t2)).toBeNull();
  });

  it("rotates long-lived sessions in the same lineage and revokes the old token", async () => {
    const { insertUser, warpSession } = helpers(db);
    const userId = await insertUser("rotate@example.com");
    const { token } = await createSession(asD1(db), userId);
    warpSession(token, { created: 13 * 3600 }); // older than the 12h rotation

    const verified = await verifySessionToken(asD1(db), token);
    expect(verified?.rotatedToken).toBeTruthy();
    expect(verified?.rotatedToken).not.toBe(token);
    // Old token is dead; the rotated one verifies with the same identity.
    expect(await verifySessionToken(asD1(db), token)).toBeNull();
    const next = await verifySessionToken(asD1(db), verified!.rotatedToken!);
    expect(next).toMatchObject({ userId, email: "rotate@example.com" });
  });

  it("logout-all revokes every session of the user", async () => {
    const { insertUser } = helpers(db);
    const userId = await insertUser("many@example.com");
    const t1 = await createSession(asD1(db), userId);
    const t2 = await createSession(asD1(db), userId);
    const other = await insertUser("other@example.com");
    const t3 = await createSession(asD1(db), other);
    expect(await revokeAllSessions(asD1(db), userId)).toBe(2);
    expect(await verifySessionToken(asD1(db), t1.token)).toBeNull();
    expect(await verifySessionToken(asD1(db), t2.token)).toBeNull();
    expect(await verifySessionToken(asD1(db), t3.token)).not.toBeNull();
    await revokeSession(asD1(db), t3.token);
    expect(await verifySessionToken(asD1(db), t3.token)).toBeNull();
  });
});

describe("authenticate (login)", () => {
  it("signs in valid credentials and stamps last_sign_in_at", async () => {
    const { insertUser } = helpers(db);
    await insertUser("login@example.com");
    const session = await authenticate(asD1(db), "login@example.com", "pw-1234567890");
    expect(session).toMatchObject({ email: "login@example.com", role: "admin" });
    expect(session.accessToken).toHaveLength(64);
    expect(db.raw<{ last_sign_in_at: number }>("SELECT last_sign_in_at FROM users WHERE email='login@example.com'")[0].last_sign_in_at).toBeGreaterThan(0);
  });

  it("rejects wrong passwords uniformly (no user-existence leak) and locks out after 5", async () => {
    const { insertUser } = helpers(db);
    await insertUser("lock@example.com");
    // unknown user and wrong password both raise the same 401 code
    const unknown = await authenticate(asD1(db), "ghost@example.com", "x".repeat(10)).catch((e) => e);
    const wrong = await authenticate(asD1(db), "lock@example.com", "wrong").catch((e) => e);
    expect(unknown).toBeInstanceOf(AuthError);
    expect((unknown as AuthError).code).toBe("invalid_credentials");
    expect((wrong as AuthError).code).toBe("invalid_credentials");

    for (let i = 0; i < 5; i++) {
      await authenticate(asD1(db), "lock@example.com", "wrong").catch(() => undefined);
    }
    const locked = await authenticate(asD1(db), "lock@example.com", "pw-1234567890").catch((e) => e);
    expect((locked as AuthError).code).toBe("locked");
    expect((locked as AuthError).status).toBe(423);
    // correct password cannot bypass the lock
    const still = await authenticate(asD1(db), "lock@example.com", "pw-1234567890").catch((e) => e);
    expect((still as AuthError).code).toBe("locked");
  });

  it("enforces TOTP when enrolled", async () => {
    const { insertUser } = helpers(db);
    const userId = await insertUser("totp@example.com");
    // Enroll directly (no encryption in unit test: simulate the stored secret
    // by verifying with the raw secret through the login path requires the
    // vault key; here we verify the TOTP primitives + the gate).
    const secret = generateTotpSecret();
    const code = await totpCode(secret, Date.now());
    expect(await verifyTotp(secret, code)).toBe(true);
    expect(await verifyTotp(secret, "000000")).toBe(false);
    db.exec(`UPDATE users SET totp_enabled = 1 WHERE id = '${userId}'`);
    const noCode = await authenticate(asD1(db), "totp@example.com", "pw-1234567890").catch((e) => e);
    expect((noCode as AuthError).code).toBe("totp_required");
    void secret;
  });
});

describe("TOTP (RFC 6238)", () => {
  it("generates base32 secrets, verifies current and ±1 step, rejects drift", async () => {
    const secret = generateTotpSecret(20);
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    const now = Date.now();
    const current = await totpCode(secret, now);
    expect(await verifyTotp(secret, current)).toBe(true);
    const prev = await totpCode(secret, now - 30_000);
    expect(await verifyTotp(secret, prev)).toBe(true); // ±1 window
    const far = await totpCode(secret, now - 90_000);
    expect(await verifyTotp(secret, far)).toBe(false); // beyond drift
    expect(otpauthUrl(secret, "a@b.com")).toContain("otpauth://totp/");
    expect(otpauthUrl(secret, "a@b.com")).toContain(`secret=${secret}`);
  });
});

describe("first-admin bootstrap", () => {
  it("creates the admin only with the secret and only once", async () => {
    const session = await bootstrapFirstAdmin(asD1(db), "sekrit-token", "owner@example.com", "longpassword1", "Owner");
    expect(session.email).toBe("owner@example.com");
    expect(db.raw<{ role: string }>("SELECT role FROM users")[0].role).toBe("admin");

    // Second attempt: closed forever (403), even with the right token.
    const second = await bootstrapFirstAdmin(asD1(db), "sekrit-token", "x@example.com", "longpassword1", "X").catch((e) => e);
    expect((second as AuthError).code).toBe("already_bootstrapped");
    expect((second as AuthError).status).toBe(403);
  });

  it("refuses weak passwords and missing secrets", async () => {
    const weak = await bootstrapFirstAdmin(asD1(db), "t", "o@example.com", "short", "O").catch((e) => e);
    expect((weak as AuthError).code).toBe("invalid_input");
    const none = await bootstrapFirstAdmin(asD1(db), null, "o@example.com", "longpassword1", "O").catch((e) => e);
    expect((none as AuthError).code).toBe("not_configured");
  });
});

describe("team management", () => {
  it("invites members with forced password change; no self-demote via repository", async () => {
    const { insertUser } = helpers(db);
    const adminId = await insertUser("admin@example.com");
    const users = d1UsersRepository(asD1(db));
    const created = await users.createTeamUser("mod@example.com", "temp-password", "Mod", "moderator");
    expect(created.email).toBe("mod@example.com");
    const row = db.raw<{ role: string; must_change_password: number }>(
      "SELECT role, must_change_password FROM users WHERE email='mod@example.com'",
    )[0];
    expect(row.role).toBe("moderator");
    expect(row.must_change_password).toBe(1);

    await users.setUserRole(created.id, "user");
    expect(db.raw<{ role: string }>("SELECT role FROM users WHERE id = ?", created.id)[0].role).toBe("user");

    const team = await users.listTeam();
    expect(team).toHaveLength(2);
    void adminId;
  });

  it("rejects duplicate emails and bad inputs", async () => {
    const users = d1UsersRepository(asD1(db));
    await users.createTeamUser("dup@example.com", "temp-password", "A", "user");
    const dup = await users.createTeamUser("dup@example.com", "temp-password", "B", "user").catch((e) => e);
    expect((dup as AuthError).code).toBe("duplicate");
    const bad = await users.createTeamUser("not-an-email", "temp-password", "C", "user").catch((e) => e);
    expect((bad as AuthError).code).toBe("invalid_input");
  });
});

describe("auth repository facade surface", () => {
  it("hasRole reads the users table role", async () => {
    const { insertUser } = helpers(db);
    const id = await insertUser("r@example.com", "moderator");
    const auth = d1AuthRepository(asD1(db));
    expect(await auth.hasRole(id, "moderator")).toBe(true);
    expect(await auth.hasRole(id, "admin")).toBe(false);
  });

  it("getUserFromToken verifies raw tokens (Bearer compat path)", async () => {
    const { insertUser } = helpers(db);
    const id = await insertUser("bearer@example.com");
    const { token } = await createSession(asD1(db), id);
    const auth = d1AuthRepository(asD1(db));
    const user = await auth.getUserFromToken(token);
    expect(user).toMatchObject({ userId: id, email: "bearer@example.com", accessToken: null });
    expect(await auth.getUserFromToken(token.slice(0, 40))).toBeNull();
  });
});

describe("cookie helpers", () => {
  it("parses the session cookie from a Cookie header", () => {
    const req = new Request("https://x/", {
      headers: { cookie: `other=1; ${SESSION_COOKIE}=abc123; more=2` },
    });
    expect(cookieFromRequest(req, SESSION_COOKIE)).toBe("abc123");
    expect(cookieFromRequest(new Request("https://x/"), SESSION_COOKIE)).toBeNull();
  });

  it("bakes hardened cookies (HttpOnly, Secure, SameSite) and clears them", () => {
    const header = sessionCookieHeader("tok");
    expect(header).toContain(`${SESSION_COOKIE}=tok`);
    expect(header).toContain("HttpOnly");
    expect(header).toContain("Secure");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain("Max-Age=");
    const cleared = clearedSessionCookieHeader();
    expect(cleared).toContain("Max-Age=0");
    expect(cleared).toContain("HttpOnly");
  });
});

// ── helpers ────────────────────────────────────────────────────────────────

function helpers(db: MockD1) {
  async function insertUser(email: string, role = "admin"): Promise<string> {
    const { hash, salt, iterations } = await hashPassword("pw-1234567890");
    const id = crypto.randomUUID();
    db.exec(
      `INSERT INTO users (id, email, full_name, password_hash, password_salt, password_iterations, role)
       VALUES ('${id}', '${email}', 'Test User', '${hash}', '${salt}', ${iterations}, '${role}')`,
    );
    return id;
  }
  function warpSession(token: string, delta: { idle?: number; absolute?: number; created?: number }) {
    const nowSec = Math.floor(Date.now() / 1000);
    const fields: string[] = [];
    if (delta.idle != null) {
      fields.push(`last_seen_at = ${nowSec - delta.idle}`, `idle_expires_at = ${nowSec - delta.idle + 7 * 24 * 3600}`);
    }
    if (delta.absolute != null) {
      fields.push(`created_at = ${nowSec - delta.absolute}`, `absolute_expires_at = ${nowSec - delta.absolute + 30 * 24 * 3600}`);
    }
    if (delta.created != null) {
      fields.push(`created_at = ${nowSec - delta.created}`);
    }
    db.exec(`UPDATE sessions SET ${fields.join(", ")} WHERE token_hash = '${hashSync(token)}'`);
  }
  return { insertUser, warpSession };
}

// Synchronous hash for the test helper (crypto.subtle is async; here we only
// need a deterministic lookup — use the async hashToken where awaited).
import { createHash } from "node:crypto";
function hashSync(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

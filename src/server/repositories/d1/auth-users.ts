/**
 * D1 auth + users repositories (G2-2): own-session auth replacing Supabase.
 *
 * Security model (ADR-004):
 *  - PBKDF2-SHA256, per-user salt, 100k iterations (Workers CPU budget),
 *    constant-time compare, lockout after 5 failures (15-min, doubling).
 *  - 256-bit session tokens, stored as SHA-256 hashes (see session.ts).
 *  - No public signup. First admin = one-time BOOTSTRAP_ADMIN_TOKEN secret;
 *    further team members are invited by an admin (temp password, forced
 *    change). TOTP optional per account.
 */
import type { D1Database } from "@cloudflare/workers-types";
import { cookies } from "next/headers";
import { iso } from "../../d1/client";
import { hashPassword, verifyPassword } from "../../auth/crypto";
import {
  createSession,
  newSessionToken,
  revokeSession,
  SESSION_COOKIE,
  verifySessionToken,
  type VerifiedSession,
} from "../../auth/session";
import { decryptSecret } from "../../auth/crypto";
import { verifyTotp } from "../../auth/totp";
import type { AppRole, AuthRepository, SessionInfo, TeamMember, UsersRepository } from "../types";
import { sha256Hex, uuid } from "../util";

export class AuthError extends Error {
  status: number;
  code: string;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
    this.name = "AuthError";
  }
}

const MAX_FAILED = 5;
const LOCK_BASE_SEC = 15 * 60;

export interface UserRow {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  password_salt: string;
  password_iterations: number;
  role: string;
  must_change_password: number;
  totp_enabled: number;
  totp_secret: string | null;
  failed_attempts: number;
  locked_until: number | null;
  created_at: number;
  last_sign_in_at: number | null;
}

const USER_COLS = `id, email, full_name, password_hash, password_salt, password_iterations, role, must_change_password, totp_enabled, totp_secret, failed_attempts, locked_until, created_at, last_sign_in_at`;

/** Full sign-in used by the login route (adds TOTP + lockout handling). */
export async function authenticate(
  db: D1Database,
  email: string,
  password: string,
  totpCode?: string,
): Promise<VerifiedSession & { accessToken: string; mustChangePassword: boolean }> {
  const cleanEmail = (email ?? "").trim().toLowerCase();
  if (!cleanEmail || !password) throw new AuthError("invalid_credentials", "Email and password are required.", 401);
  const user = await db
    .prepare(`SELECT ${USER_COLS} FROM users WHERE email = ?`)
    .bind(cleanEmail)
    .first<UserRow>();

  // Uniform failure surface: never reveal whether the account exists.
  const nowSec = Math.floor(Date.now() / 1000);
  const genericFailure = () => new AuthError("invalid_credentials", "Invalid email or password.", 401);
  if (!user) {
    // Burn comparable CPU so timing does not leak account existence.
    await verifyPassword(password, "00".repeat(16), "00".repeat(32), 100_000);
    throw genericFailure();
  }
  if (user.locked_until && user.locked_until > nowSec) {
    const minutes = Math.ceil((user.locked_until - nowSec) / 60);
    throw new AuthError("locked", `Account locked. Try again in ~${minutes} min.`, 423);
  }
  const ok = await verifyPassword(password, user.password_salt, user.password_hash, user.password_iterations);
  if (!ok) {
    const failed = user.failed_attempts + 1;
    const lockedUntil = failed >= MAX_FAILED ? nowSec + LOCK_BASE_SEC * Math.pow(2, failed - MAX_FAILED) : null;
    await db
      .prepare(`UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?`)
      .bind(failed, lockedUntil, user.id)
      .run();
    throw genericFailure();
  }

  // TOTP (admins who enrolled must present a valid code).
  if (user.totp_enabled === 1) {
    const vaultKey = process.env.VAULT_ENCRYPTION_KEY;
    if (!totpCode || !user.totp_secret || !vaultKey) {
      throw new AuthError("totp_required", "Enter your authenticator code.", 401);
    }
    const secret = await decryptSecret(user.totp_secret, vaultKey);
    if (!(await verifyTotp(secret, totpCode))) {
      throw new AuthError("totp_invalid", "Invalid authenticator code.", 401);
    }
  }

  // Success: reset counters, stamp sign-in, create the session.
  await db
    .prepare(`UPDATE users SET failed_attempts = 0, locked_until = NULL, last_sign_in_at = ? WHERE id = ?`)
    .bind(nowSec, user.id)
    .run();
  const { token } = await createSession(db, user.id);
  return {
    userId: user.id,
    email: user.email,
    role: user.role,
    mustChangePassword: user.must_change_password === 1,
    accessToken: token,
  };
}

/** One-time bootstrap of the first admin (never first-signup-wins). */
export async function bootstrapFirstAdmin(
  db: D1Database,
  bootstrapSecret: string | null | undefined,
  email: string,
  password: string,
  fullName: string,
): Promise<SessionInfo> {
  const { total } =
    (await db.prepare(`SELECT COUNT(*) AS total FROM users`).first<{ total: number }>()) ?? {};
  if ((total ?? 0) > 0) {
    throw new AuthError("already_bootstrapped", "This instance already has team accounts.", 403);
  }
  if (!bootstrapSecret) {
    throw new AuthError("not_configured", "Bootstrap secret is not configured on the Worker.", 503);
  }
  const cleanEmail = (email ?? "").trim().toLowerCase();
  if (!/^[^ @]+@[^ @]+\.[^ @]+$/.test(cleanEmail)) {
    throw new AuthError("invalid_input", "A valid email is required.", 400);
  }
  if ((password ?? "").length < 10) {
    throw new AuthError("invalid_input", "Bootstrap password must be at least 10 characters.", 400);
  }
  const { hash, salt, iterations } = await hashPassword(password);
  const id = uuid();
  await db
    .prepare(
      `INSERT INTO users (id, email, full_name, password_hash, password_salt, password_iterations, role, must_change_password)
       VALUES (?, ?, ?, ?, ?, ?, 'admin', 0)`,
    )
    .bind(id, cleanEmail, (fullName ?? "").trim(), hash, salt, iterations)
    .run();
  const { token } = await createSession(db, id);
  return { userId: id, email: cleanEmail, accessToken: token };
}

// ── Repositories ───────────────────────────────────────────────────────────

export function d1AuthRepository(db: D1Database): AuthRepository {
  return {
    async getSession(): Promise<SessionInfo | null> {
      try {
        const store = await cookies();
        const token = store.get(SESSION_COOKIE)?.value;
        if (!token) return null;
        const verified = await verifySessionToken(db, token);
        return verified
          ? { userId: verified.userId, email: verified.email, accessToken: null }
          : null;
      } catch {
        // cookies() unavailable in this context (build/prerender)
        return null;
      }
    },

    async signIn(email: string, password: string): Promise<SessionInfo> {
      const result = await authenticate(db, email, password);
      return { userId: result.userId, email: result.email, accessToken: result.accessToken };
    },

    async signOut() {
      try {
        const store = await cookies();
        const token = store.get(SESSION_COOKIE)?.value;
        if (token) await revokeSession(db, token);
      } catch {
        // no cookie context — nothing to revoke
      }
    },

    onAuthStateChange(_callback: (session: SessionInfo | null) => void): () => void {
      // Server-side there is nothing to subscribe to; the browser impl
      // (http repo) uses fetch + broadcast events.
      return () => undefined;
    },

    async hasRole(userId: string, role: AppRole): Promise<boolean> {
      const row = await db
        .prepare(`SELECT role FROM users WHERE id = ?`)
        .bind(userId)
        .first<{ role: string }>();
      return row?.role === role;
    },

    async getUserFromToken(token: string): Promise<SessionInfo | null> {
      const verified = await verifySessionToken(db, token);
      return verified
        ? { userId: verified.userId, email: verified.email, accessToken: null }
        : null;
    },
  };
}

export function d1UsersRepository(db: D1Database): UsersRepository {
  return {
    async listTeam(): Promise<TeamMember[]> {
      const { results } = await db
        .prepare(`SELECT id, email, full_name, role, created_at, last_sign_in_at FROM users ORDER BY created_at ASC`)
        .all<UserRow>();
      return (results ?? []).map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.full_name,
        createdAt: iso(u.created_at),
        lastSignInAt: u.last_sign_in_at ? iso(u.last_sign_in_at) : null,
        role: u.role as AppRole,
      }));
    },

    async createTeamUser(email, password, fullName, role: AppRole) {
      const cleanEmail = (email ?? "").trim().toLowerCase();
      if (!/^[^ @]+@[^ @]+\.[^ @]+$/.test(cleanEmail)) {
        throw new AuthError("invalid_input", "A valid email is required.", 400);
      }
      if ((password ?? "").length < 8) {
        throw new AuthError("invalid_input", "Temporary password must be at least 8 characters.", 400);
      }
      if (role !== "admin" && role !== "moderator" && role !== "user") {
        throw new AuthError("invalid_input", "Invalid role.", 400);
      }
      const existing = await db
        .prepare(`SELECT id FROM users WHERE email = ?`)
        .bind(cleanEmail)
        .first<{ id: string }>();
      if (existing) throw new AuthError("duplicate", "A team member with this email already exists.", 409);
      const { hash, salt, iterations } = await hashPassword(password);
      const id = uuid();
      await db
        .prepare(
          `INSERT INTO users (id, email, full_name, password_hash, password_salt, password_iterations, role, must_change_password)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        )
        .bind(id, cleanEmail, (fullName ?? "").trim(), hash, salt, iterations, role)
        .run();
      return { id, email: cleanEmail };
    },

    async setUserRole(userId: string, role: AppRole) {
      // No self-demote guard is enforced at the route layer (caller session);
      // repository keeps single-role semantics via UPDATE.
      await db
        .prepare(`UPDATE users SET role = ? WHERE id = ?`)
        .bind(role, userId)
        .run();
    },
  };
}

/** Extra admin-auth operations used by the auth routes (not in the facade). */
export function d1AuthAdminOps(db: D1Database) {
  return {
    async setUserPassword(
      userId: string,
      currentPassword: string | null,
      newPassword: string,
    ): Promise<void> {
      if ((newPassword ?? "").length < 10) {
        throw new AuthError("invalid_input", "New password must be at least 10 characters.", 400);
      }
      const user = await db
        .prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`)
        .bind(userId)
        .first<UserRow>();
      if (!user) throw new AuthError("not_found", "Account not found.", 404);
      if (currentPassword != null) {
        const ok = await verifyPassword(
          currentPassword,
          user.password_salt,
          user.password_hash,
          user.password_iterations,
        );
        if (!ok) throw new AuthError("invalid_credentials", "Current password is incorrect.", 401);
      }
      const { hash, salt, iterations } = await hashPassword(newPassword);
      await db
        .prepare(
          `UPDATE users SET password_hash = ?, password_salt = ?, password_iterations = ?, must_change_password = 0 WHERE id = ?`,
        )
        .bind(hash, salt, iterations, userId)
        .run();
    },

    async beginTotpEnrollment(userId: string, vaultKey: string) {
      const user = await db
        .prepare(`SELECT id, email, totp_enabled FROM users WHERE id = ?`)
        .bind(userId)
        .first<{ id: string; email: string; totp_enabled: number }>();
      if (!user) throw new AuthError("not_found", "Account not found.", 404);
      if (user.totp_enabled === 1) {
        throw new AuthError("already_enabled", "TOTP is already enabled for this account.", 409);
      }
      // Issue a one-time enrollment secret: valid once, 10 minutes.
      const token = newSessionToken();
      const { generateTotpSecret, otpauthUrl } = await import("../../auth/totp");
      const secret = generateTotpSecret();
      const { encryptSecret } = await import("../../auth/crypto");
      const envelope = await encryptSecret(secret, vaultKey);
      const at = Math.floor(Date.now() / 1000);
      // Store the pending enrollment in vault_meta with a 10-min TTL key.
      await db
        .prepare(
          `INSERT INTO vault_meta (key, value, updated_at) VALUES (?, ?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        )
        .bind(`totp_pending:${token}`, JSON.stringify({ userId, envelope, expires: at + 600 }), at)
        .run();
      return { token, secret, otpauth: otpauthUrl(secret, user.email) };
    },

    async confirmTotpEnrollment(token: string, code: string, vaultKey: string) {
      const at = Math.floor(Date.now() / 1000);
      const row = await db
        .prepare(`SELECT value, updated_at FROM vault_meta WHERE key = ?`)
        .bind(`totp_pending:${token}`)
        .first<{ value: string; updated_at: number }>();
      if (!row) throw new AuthError("not_found", "No pending TOTP enrollment.", 404);
      const payload = JSON.parse(row.value) as { userId: string; envelope: string; expires: number };
      if (payload.expires < at) {
        await db
          .prepare(`DELETE FROM vault_meta WHERE key = ?`)
          .bind(`totp_pending:${token}`)
          .run();
        throw new AuthError("expired", "Enrollment expired — start again.", 410);
      }
      const secret = await decryptSecret(payload.envelope, vaultKey);
      if (!(await verifyTotp(secret, code))) {
        throw new AuthError("totp_invalid", "That code did not match. Try the next one.", 401);
      }
      await db
        .prepare(`UPDATE users SET totp_enabled = 1, totp_secret = ? WHERE id = ?`)
        .bind(payload.envelope, payload.userId)
        .run();
      await db
        .prepare(`DELETE FROM vault_meta WHERE key = ?`)
        .bind(`totp_pending:${token}`)
        .run();
      return { ok: true };
    },

    async disableTotp(userId: string) {
      await db
        .prepare(`UPDATE users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?`)
        .bind(userId)
        .run();
    },

    async userExists(): Promise<boolean> {
      const row = await db.prepare(`SELECT COUNT(*) AS total FROM users`).first<{ total: number }>();
      return (row?.total ?? 0) > 0;
    },

    async ipHash(ip: string): Promise<string> {
      return (await sha256Hex(`ip:${ip}`)).slice(0, 32);
    },
  };
}

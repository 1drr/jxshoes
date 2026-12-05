/**
 * Session management (G2-2): random 256-bit tokens, stored hashed.
 *
 * Token layout: 32 random bytes, hex-encoded (64 chars) — the raw value
 * lives only in the HttpOnly+Secure+SameSite cookie and (compat) the
 * Authorization: Bearer header; D1 stores hex(SHA-256(token)).
 *
 * Expiry: idle 7 days (sliding, refreshed at most once a minute), absolute
 * 30 days. Rotation: sessions older than 12h of life are replaced (same
 * lineage family, old row deleted) — route handlers apply the fresh cookie;
 * server components skip rotation (they cannot set cookies).
 * logout-all: DELETE every session of the user.
 */
import type { D1Database } from "@cloudflare/workers-types";
import { now } from "../d1/client";
import { randomHex, sha256Hex, uuid } from "../repositories/util";

export const SESSION_COOKIE = "jxshoes_session";
export const IDLE_WINDOW_SEC = 7 * 24 * 3600;
export const ABSOLUTE_WINDOW_SEC = 30 * 24 * 3600;
const ROTATE_AFTER_SEC = 12 * 3600;
const LAST_SEEN_REFRESH_SEC = 60;

export interface SessionRow {
  token_hash: string;
  user_id: string;
  family: string;
  created_at: number;
  last_seen_at: number;
  idle_expires_at: number;
  absolute_expires_at: number;
  rotated_from: string | null;
  ip_hash: string | null;
}

export interface VerifiedSession {
  userId: string;
  email: string | null;
  role: string;
  mustChangePassword: boolean;
  /** Set when the session was rotated during verification (apply as cookie). */
  rotatedToken?: string;
}

export async function hashToken(token: string): Promise<string> {
  return sha256Hex(token);
}

export function newSessionToken(): string {
  return randomHex(32);
}

export async function createSession(
  db: D1Database,
  userId: string,
  opts: { family?: string; ipHash?: string | null; rotatedFrom?: string } = {},
): Promise<{ token: string; expiresAt: number }> {
  const token = newSessionToken();
  const tokenHash = await hashToken(token);
  const at = now();
  const family = opts.family ?? uuid();
  await db
    .prepare(
      `INSERT INTO sessions (token_hash, user_id, family, created_at, last_seen_at, idle_expires_at, absolute_expires_at, rotated_from, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      tokenHash,
      userId,
      family,
      at,
      at,
      at + IDLE_WINDOW_SEC,
      at + ABSOLUTE_WINDOW_SEC,
      opts.rotatedFrom ?? null,
      opts.ipHash ?? null,
    )
    .run();
  return { token, expiresAt: at + ABSOLUTE_WINDOW_SEC };
}

interface UserLite {
  id: string;
  email: string;
  role: string;
  must_change_password: number;
  locked_until: number | null;
}

/**
 * Verify a raw token against D1: checks idle + absolute expiry, refreshes
 * last_seen (rate-limited), rotates long-lived sessions. Returns the
 * session context or null. Never throws on invalid sessions.
 */
export async function verifySessionToken(
  db: D1Database,
  token: string,
): Promise<VerifiedSession | null> {
  try {
    if (!token || token.length < 32) return null;
    const tokenHash = await hashToken(token);
    const row = await db
      .prepare(`SELECT * FROM sessions WHERE token_hash = ?`)
      .bind(tokenHash)
      .first<SessionRow>();
    if (!row) return null;
    const at = now();
    if (at > row.idle_expires_at || at > row.absolute_expires_at) {
      await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
      return null;
    }
    const user = await db
      .prepare(`SELECT id, email, role, must_change_password FROM users WHERE id = ?`)
      .bind(row.user_id)
      .first<UserLite>();
    if (!user) return null;

    // Sliding idle window + rotation (both are writes; keep them cheap).
    const stale = at - row.last_seen_at > LAST_SEEN_REFRESH_SEC;
    const shouldRotate = at - row.created_at > ROTATE_AFTER_SEC;
    if (stale || shouldRotate) {
      if (shouldRotate) {
        const rotated = await createSession(db, row.user_id, {
          family: row.family,
          rotatedFrom: row.token_hash,
        });
        await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
        return {
          userId: user.id,
          email: user.email,
          role: user.role,
          mustChangePassword: user.must_change_password === 1,
          rotatedToken: rotated.token,
        };
      }
      await db
        .prepare(
          `UPDATE sessions SET last_seen_at = ?, idle_expires_at = ? WHERE token_hash = ?`,
        )
        .bind(at, at + IDLE_WINDOW_SEC, tokenHash)
        .run();
    }
    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      mustChangePassword: user.must_change_password === 1,
    };
  } catch (e) {
    console.error("[auth] session verification failed:", e);
    return null;
  }
}

export async function revokeSession(db: D1Database, token: string): Promise<void> {
  const tokenHash = await hashToken(token);
  await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
}

export async function revokeAllSessions(db: D1Database, userId: string): Promise<number> {
  const res = await db.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(userId).run();
  return res.meta?.changes ?? 0;
}

/** Parse a cookie value out of a Cookie header (no dependency needed). */
export function cookieFromRequest(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

export const SESSION_COOKIE_ATTRS = (maxAgeSec: number) =>
  `${SESSION_COOKIE}=<TOKEN>; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;

export function sessionCookieHeader(token: string, maxAgeSec = ABSOLUTE_WINDOW_SEC): string {
  return SESSION_COOKIE_ATTRS(maxAgeSec).replace("<TOKEN>", token);
}

export function clearedSessionCookieHeader(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

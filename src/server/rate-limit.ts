/**
 * Fixed-window rate limiter on the D1 `rate_limits` table (migration 0001).
 *
 * G2-2 ships this D1 implementation so login/track-order guards work from
 * day one; G2-6 adds a Durable Object limiter for hot paths with tighter
 * windows — same function signature, so routes never change.
 *
 * Semantics: window_start defines the window; a request after the window
 * expires resets the counter. Lazy cleanup of expired rows on every write.
 */
import type { D1Database } from "@cloudflare/workers-types";
import { now } from "./d1/client";
import { sha256Hex } from "./repositories/util";

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

export async function checkRateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSec: number,
): Promise<RateLimitResult> {
  const at = now();
  try {
    // Single conditional upsert: continue the open window or start a new
    // one. Numbered parameters (?1..?4), one bind per index:
    //   ?1 key · ?2 now · ?3 window seconds · ?4 expiry
    const res = await db
      .prepare(
        `INSERT INTO rate_limits (key, count, window_start, expires_at)
         VALUES (?1, 1, ?2, ?4)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN rate_limits.window_start + ?3 <= ?2 THEN 1 ELSE rate_limits.count + 1 END,
           window_start = CASE WHEN rate_limits.window_start + ?3 <= ?2 THEN ?2 ELSE rate_limits.window_start END,
           expires_at = ?4
         RETURNING count, window_start`,
      )
      .bind(key, at, windowSec, at + windowSec)
      .first<{ count: number; window_start: number }>();

    // Occasional lazy cleanup (1% of calls) keeps the table small.
    if (Math.random() < 0.01) {
      await db.prepare(`DELETE FROM rate_limits WHERE expires_at < ?`).bind(at).run().catch(() => undefined);
    }

    const count = res?.count ?? 1;
    const windowStart = res?.window_start ?? at;
    const retryAfterSec = Math.max(1, windowStart + windowSec - at);
    return { ok: count <= limit, remaining: Math.max(0, limit - count), retryAfterSec };
  } catch (e) {
    // Fail OPEN: availability beats lockout on limiter errors (documented
    // in ADR-004; the DO limiter in G2-6 removes this failure mode).
    console.error("[rate-limit] check failed:", e);
    return { ok: true, remaining: limit, retryAfterSec: 0 };
  }
}

/** Client IP (best effort) → hashed key (privacy: no raw IPs in D1). */
export async function rateLimitKey(
  db: D1Database | null,
  scope: string,
  req: Request,
): Promise<string> {
  const ip =
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const hash = await sha256Hex(`${scope}:${ip}`);
  void db;
  return hash.slice(0, 40);
}

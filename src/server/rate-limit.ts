/**
 * Rate limiting (G2-6) — Durable Object first, D1 fallback.
 *
 * checkRateLimit() asks the ops Worker's RateLimiter DO through the OPS
 * service binding (exact fixed-window, distributed). When the binding or
 * the ops Worker is unavailable (local dev, partial deploys), it falls
 * back to the D1 `rate_limits` table — the same fixed-window semantics —
 * so routes never lose their guard.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, Fetcher } from "@cloudflare/workers-types";
import { now } from "./d1/client";
import { sha256Hex } from "./repositories/util";

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

/** Best-effort client IP (hashed for privacy before storage). */
async function clientIpHash(scope: string, req: Request): Promise<string> {
  const ip =
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  return (await sha256Hex(`${scope}:${ip}`)).slice(0, 40);
}

async function checkViaOps(
  key: string,
  limit: number,
  windowSec: number,
): Promise<RateLimitResult | null> {
  try {
    const { env } = getCloudflareContext() as unknown as {
      env?: { OPS?: Fetcher; OPS_INTERNAL_TOKEN?: string };
    };
    if (!env?.OPS || !env.OPS_INTERNAL_TOKEN) return null;
    const url = `https://ops.internal/rate-limit?key=${encodeURIComponent(key)}&limit=${limit}&window=${windowSec}`;
    const res = await env.OPS.fetch(url, {
      method: "POST",
      headers: { "X-Ops-Token": env.OPS_INTERNAL_TOKEN },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok: boolean; count?: number; retryAfterSec?: number };
    return {
      ok: Boolean(json.ok),
      remaining: Math.max(0, limit - (json.count ?? 1)),
      retryAfterSec: Math.max(1, json.retryAfterSec ?? windowSec),
    };
  } catch {
    return null;
  }
}

export async function checkRateLimit(
  db: D1Database,
  scope: string,
  req: Request,
  limit: number,
  windowSec: number,
): Promise<RateLimitResult> {
  // Scope is folded into the hashed key (e.g. "login:<hash>").
  const key = await clientIpHash(scope, req);
  const viaOps = await checkViaOps(`${scope}:${key}`, limit, windowSec);
  if (viaOps) return viaOps;
  return checkRateLimitD1(db, `${scope}:${key}`, limit, windowSec);
}

/** D1 fixed-window fallback (migration 0001 rate_limits table). */
async function checkRateLimitD1(
  db: D1Database,
  key: string,
  limit: number,
  windowSec: number,
): Promise<RateLimitResult> {
  const at = now();
  try {
    // Numbered parameters (?1..?4), one bind per index:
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

    if (Math.random() < 0.01) {
      await db.prepare(`DELETE FROM rate_limits WHERE expires_at < ?`).bind(at).run().catch(() => undefined);
    }

    const count = res?.count ?? 1;
    const windowStart = res?.window_start ?? at;
    const retryAfterSec = Math.max(1, windowStart + windowSec - at);
    return { ok: count <= limit, remaining: Math.max(0, limit - count), retryAfterSec };
  } catch (e) {
    // Fail OPEN: availability beats lockout on limiter errors (ADR-004).
    console.error("[rate-limit] check failed:", e);
    return { ok: true, remaining: limit, retryAfterSec: 0 };
  }
}

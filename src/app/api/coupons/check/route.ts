/** POST /api/coupons/check — read-only coupon preview for checkout (§2.7). */
import { getServerD1 } from "@/server/d1/client";
import { d1OrdersRepository } from "@/server/repositories/d1/orders";
import { checkRateLimit, rateLimitKey } from "@/server/rate-limit";
import { hasApiHeader } from "@/server/auth/guard";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) {
    return new Response(JSON.stringify({ error: "Missing API header." }), { status: 403, headers: { "Content-Type": "application/json" } });
  }
  const db = getServerD1();
  if (!db) {
    return new Response(JSON.stringify({ error: "Backend unavailable." }), { status: 503, headers: { "Content-Type": "application/json" } });
  }
  const key = await rateLimitKey(db, "coupon-check", req);
  const limit = await checkRateLimit(db, `coupon:${key}`, 30, 60);
  if (!limit.ok) {
    return new Response(JSON.stringify({ error: "Too many checks." }), { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(limit.retryAfterSec) } });
  }
  let body: { code?: string; subtotal?: number };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid body." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
  const result = await d1OrdersRepository(db).checkCoupon(
    String(body.code ?? ""),
    Math.max(0, Number(body.subtotal) || 0),
  );
  return new Response(JSON.stringify(result), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

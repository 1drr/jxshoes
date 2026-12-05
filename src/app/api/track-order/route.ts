/**
 * POST /api/track-order — public order tracking (ENGINE_SPEC §2.3):
 * order number + matching phone digits, rate limited 15/min/IP, at most
 * one row of status/date, no PII, no items.
 */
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
  const key = await rateLimitKey(db, "track-order", req);
  const limit = await checkRateLimit(db, `track:${key}`, 15, 60);
  if (!limit.ok) {
    return new Response(JSON.stringify({ error: "Too many lookups — please wait." }), {
      status: 429,
      headers: { "Content-Type": "application/json", "Retry-After": String(limit.retryAfterSec) },
    });
  }
  let body: { orderNumber?: number | string; phone?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid body." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
  // Order numbers may arrive as "#1001" — strip non-digits like the UI does.
  const raw = String(body.orderNumber ?? "").replace(/[^0-9]/g, "");
  const orderNumber = Number(raw);
  const tracked = await d1OrdersRepository(db).trackOrder(orderNumber, String(body.phone ?? ""));
  return new Response(JSON.stringify(tracked), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

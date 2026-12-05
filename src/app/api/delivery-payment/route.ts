/**
 * POST /api/delivery-payment — the manual bKash delivery-fee flow:
 *   {mode:"info"}   → order+phone-verified delivery charge, payment status
 *                     and the bKash number (ENGINE_SPEC §2.4 — the ONLY
 *                     public surface for bkash_number)
 *   {mode:"submit"} → customer submits their sender number (§2.5, BD mobile
 *                     regex, guarded against verified/cancelled orders)
 */
import { getServerD1 } from "@/server/d1/client";
import { d1OrdersRepository, OrderEngineError } from "@/server/repositories/d1/orders";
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
  const key = await rateLimitKey(db, "delivery-payment", req);
  const limit = await checkRateLimit(db, `pay:${key}`, 15, 60);
  if (!limit.ok) {
    return new Response(JSON.stringify({ error: "Too many attempts." }), { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(limit.retryAfterSec) } });
  }
  let body: { mode?: string; orderNumber?: number | string; phone?: string; sender?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid body." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
  const raw = String(body.orderNumber ?? "").replace(/[^0-9]/g, "");
  const orderNumber = Number(raw);
  const repo = d1OrdersRepository(db);
  try {
    if (body.mode === "submit") {
      const ok = await repo.submitDeliveryPayment(orderNumber, String(body.phone ?? ""), String(body.sender ?? ""));
      return new Response(JSON.stringify({ ok }), {
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }
    const info = await repo.deliveryPaymentInfo(orderNumber, String(body.phone ?? ""));
    return new Response(JSON.stringify(info), {
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof OrderEngineError) {
      return new Response(JSON.stringify({ error: e.message, code: e.code }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    console.error("[delivery-payment]", e);
    return new Response(JSON.stringify({ error: "Request failed." }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}

/**
 * POST /api/orders — guest checkout, the money path (ENGINE_SPEC §2.1/2.2).
 * Server-authoritative: validation, pricing, stock reservation, coupon
 * redemption all inside ONE D1 batch() in the repository. Rate limited
 * 10/min/IP (abuse guard; the batch itself protects integrity).
 */
import { getServerD1 } from "@/server/d1/client";
import { d1OrdersRepository, OrderEngineError } from "@/server/repositories/d1/orders";
import { checkRateLimit, rateLimitKey } from "@/server/rate-limit";
import { hasApiHeader } from "@/server/auth/guard";

export const runtime = "nodejs";

const json = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return json(403, { error: "Missing API header.", code: "csrf" });
  const db = getServerD1();
  if (!db) return json(503, { error: "Order backend unavailable.", code: "no_backend" });

  const key = await rateLimitKey(db, "orders", req);
  const limit = await checkRateLimit(db, `orders:${key}`, 10, 60);
  if (!limit.ok) {
    return json(429, { error: "Too many order attempts — please wait a moment.", code: "rate_limited" }, {
      "Retry-After": String(limit.retryAfterSec),
    });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Invalid request body.", code: "bad_request" });
  }
  const input = normalize(body);
  try {
    const orderNumber = await d1OrdersRepository(db).placeOrder(input);
    return json(201, { orderNumber });
  } catch (e) {
    if (e instanceof OrderEngineError) {
      const status = e.code === "invalid_input" || e.code === "invalid_items" ? 400 : 409;
      return json(status, { error: e.message, code: e.code });
    }
    console.error("[orders POST]", e);
    return json(500, { error: "Order could not be placed.", code: "internal" });
  }
}

function normalize(body: unknown) {
  const b = (body ?? {}) as Record<string, unknown>;
  const items = Array.isArray(b.items) ? b.items : [];
  return {
    name: String(b.name ?? ""),
    phone: String(b.phone ?? ""),
    address: String(b.address ?? ""),
    area: String(b.area ?? ""),
    insideDhaka: Boolean(b.insideDhaka ?? b.inside_dhaka),
    note: String(b.note ?? ""),
    email: b.email == null ? null : String(b.email),
    couponCode: b.couponCode == null ? (b.coupon_code == null ? null : String(b.coupon_code)) : String(b.couponCode),
    items: items.map((it) => {
      const i = (it ?? {}) as Record<string, unknown>;
      return {
        product_id: String(i.product_id ?? i.productId ?? ""),
        quantity: Number(i.quantity ?? 1),
        size: i.size == null ? null : String(i.size),
        color: i.color == null ? null : String(i.color),
      };
    }),
  };
}

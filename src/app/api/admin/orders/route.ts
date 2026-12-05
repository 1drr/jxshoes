/**
 * /api/admin/orders — the order console surface (G2-3 boundary!).
 * GET   → admin OR moderator (list / items / events / single)
 * PATCH → admin OR moderator with the COLUMN POLICY: moderators may only
 *         touch status, payment_status, payment_sender, note — the exact
 *         Postgres guard_moderator_order_update contract (ENGINE_SPEC §3).
 */
import { getServerD1 } from "@/server/d1/client";
import { d1OrdersRepository, OrderEngineError } from "@/server/repositories/d1/orders";
import {
  enforceOrderColumnPolicy,
  hasApiHeader,
  jsonWithAuth,
  requireOrderAccess,
} from "@/server/auth/guard";
import type { OrderUpdate } from "@/server/repositories/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const ctx = await requireOrderAccess(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const url = new URL(req.url);
  const repo = d1OrdersRepository(db);
  const id = url.searchParams.get("id");
  if (id) return jsonWithAuth(await repo.getOrder(id), { status: 200 }, ctx);
  const items = url.searchParams.get("items");
  if (items) return jsonWithAuth(await repo.listOrderItems(items), { status: 200 }, ctx);
  const events = url.searchParams.get("events");
  if (events) return jsonWithAuth(await repo.listOrderEvents(events), { status: 200 }, ctx);
  if (url.searchParams.get("all_items")) {
    return jsonWithAuth(await repo.listAllOrderItems(), { status: 200 }, ctx);
  }
  return jsonWithAuth(await repo.listOrders(), { status: 200 }, ctx);
}

export async function PATCH(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireOrderAccess(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  let body: { id?: string; patch?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return jsonWithAuth({ error: "Invalid body.", code: "bad_request" }, { status: 400 });
  }
  if (!body.id || !body.patch) {
    return jsonWithAuth({ error: "Order id and patch required.", code: "bad_request" }, { status: 400 });
  }
  try {
    const patch = enforceOrderColumnPolicy(ctx.session.role as "admin" | "moderator" | "user", body.patch) as OrderUpdate;
    await d1OrdersRepository(db).updateOrder(body.id, patch, { email: ctx.session.email });
    return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
  } catch (e) {
    if (e instanceof OrderEngineError) {
      return jsonWithAuth({ error: e.message, code: e.code }, { status: e.code === "not_found" ? 404 : 409 });
    }
    const status = (e as { status?: number }).status ?? 400;
    return jsonWithAuth({ error: (e as Error).message, code: "policy" }, { status });
  }
}

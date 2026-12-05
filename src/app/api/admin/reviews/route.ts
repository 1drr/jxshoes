/** /api/admin/reviews — review moderation (admin only; public reads stay approved-only). */
import { getServerD1 } from "@/server/d1/client";
import { d1ReviewsRepository } from "@/server/repositories/d1/reviews-coupons";
import { hasApiHeader, jsonWithAuth, requireAdmin } from "@/server/auth/guard";
import type { AdminReview } from "@/server/repositories/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  return jsonWithAuth(await d1ReviewsRepository(db).listAdminReviews(), { status: 200 }, ctx);
}

export async function PATCH(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  let body: { id?: string; patch?: Partial<Omit<AdminReview, "products" | "id" | "product_id" | "created_at">> };
  try {
    body = await req.json();
  } catch {
    return jsonWithAuth({ error: "Invalid body.", code: "bad_request" }, { status: 400 });
  }
  if (!body.id) return jsonWithAuth({ error: "Review id required.", code: "bad_request" }, { status: 400 });
  await d1ReviewsRepository(db).updateReview(body.id, body.patch ?? {});
  return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
}

export async function DELETE(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return jsonWithAuth({ error: "Review id required.", code: "bad_request" }, { status: 400 });
  await d1ReviewsRepository(db).deleteReview(id);
  return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
}

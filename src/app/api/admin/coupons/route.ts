/** /api/admin/coupons — coupon CRUD (admin only; public surface is check/checkout only). */
import { getServerD1 } from "@/server/d1/client";
import { d1CouponsRepository } from "@/server/repositories/d1/reviews-coupons";
import { hasApiHeader, jsonWithAuth, requireAdmin } from "@/server/auth/guard";
import type { CouponDraft } from "@/server/repositories/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  return jsonWithAuth(await d1CouponsRepository(db).listCoupons(), { status: 200 }, ctx);
}

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  let draft: CouponDraft;
  try {
    draft = (await req.json()) as CouponDraft;
  } catch {
    return jsonWithAuth({ error: "Invalid body.", code: "bad_request" }, { status: 400 });
  }
  try {
    await d1CouponsRepository(db).upsertCoupon(draft);
    return jsonWithAuth({ ok: true }, { status: 201 }, ctx);
  } catch (e) {
    return jsonWithAuth({ error: (e as Error).message, code: "invalid_coupon" }, { status: 400 });
  }
}

export async function DELETE(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return jsonWithAuth({ error: "Coupon id required.", code: "bad_request" }, { status: 400 });
  await d1CouponsRepository(db).deleteCoupon(id);
  return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
}

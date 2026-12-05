/** POST /api/admin/products/categories — junction delta update (admin only). */
import { getServerD1 } from "@/server/d1/client";
import { d1CatalogRepository } from "@/server/repositories/d1/catalog";
import { hasApiHeader, jsonWithAuth, requireAdmin } from "@/server/auth/guard";

export const runtime = "nodejs";

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  let body: { productId?: string; toAdd?: string[]; toRemove?: string[] };
  try {
    body = await req.json();
  } catch {
    return jsonWithAuth({ error: "Invalid body.", code: "bad_request" }, { status: 400 });
  }
  if (!body.productId) return jsonWithAuth({ error: "productId required.", code: "bad_request" }, { status: 400 });
  await d1CatalogRepository(db).setProductCategories(
    body.productId,
    body.toAdd ?? [],
    body.toRemove ?? [],
  );
  return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
}

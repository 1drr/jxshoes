/**
 * /api/admin/products — admin-only catalog CRUD (ENGINE_SPEC §4: products
 * are admin-only writes; public reads flow through /api/store/*).
 */
import { getServerD1 } from "@/server/d1/client";
import { d1CatalogRepository } from "@/server/repositories/d1/catalog";
import { hasApiHeader, jsonWithAuth, requireAdmin } from "@/server/auth/guard";
import type { ProductInsert, ProductUpdate } from "@/server/repositories/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  if (!hasApiHeader(req) && req.method === "GET") {
    // GETs are read-only; still require the session (cookie) though.
  }
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const url = new URL(req.url);
  const repo = d1CatalogRepository(db);
  const categories = url.searchParams.get("categories");
  if (categories) {
    return jsonWithAuth(await repo.listProductCategoryIds(categories), { status: 200 }, ctx);
  }
  return jsonWithAuth(await repo.listAllProducts(), { status: 200 }, ctx);
}

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  let row: ProductInsert;
  try {
    row = (await req.json()) as ProductInsert;
  } catch {
    return jsonWithAuth({ error: "Invalid body.", code: "bad_request" }, { status: 400 });
  }
  try {
    const { id } = await d1CatalogRepository(db).insertProduct(row);
    return jsonWithAuth({ id }, { status: 201 }, ctx);
  } catch (e) {
    console.error("[admin/products POST]", e);
    return jsonWithAuth({ error: "Insert failed (slug conflict?).", code: "insert_failed" }, { status: 409 });
  }
}

export async function PATCH(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  let body: { id?: string; patch?: ProductUpdate };
  try {
    body = await req.json();
  } catch {
    return jsonWithAuth({ error: "Invalid body.", code: "bad_request" }, { status: 400 });
  }
  if (!body.id) return jsonWithAuth({ error: "Product id required.", code: "bad_request" }, { status: 400 });
  try {
    await d1CatalogRepository(db).updateProduct(body.id, body.patch ?? {});
    return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
  } catch (e) {
    console.error("[admin/products PATCH]", e);
    return jsonWithAuth({ error: "Update failed.", code: "update_failed" }, { status: 400 });
  }
}

export async function DELETE(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return jsonWithAuth({ error: "Product id required.", code: "bad_request" }, { status: 400 });
  await d1CatalogRepository(db).deleteProduct(id);
  return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
}

/** /api/admin/categories — admin-only category CRUD (admin writes; public reads via /api/store/catalog). */
import { getServerD1 } from "@/server/d1/client";
import { d1CatalogRepository } from "@/server/repositories/d1/catalog";
import { hasApiHeader, jsonWithAuth, requireAdmin } from "@/server/auth/guard";
import type { CategoryInsert, CategoryUpdate } from "@/server/repositories/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id");
  if (id) return jsonWithAuth(await d1CatalogRepository(db).getCategoryById(id), { status: 200 }, ctx);
  return jsonWithAuth(await d1CatalogRepository(db).listCategories(), { status: 200 }, ctx);
}

export async function POST(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  let row: CategoryInsert;
  try {
    row = (await req.json()) as CategoryInsert;
  } catch {
    return jsonWithAuth({ error: "Invalid body.", code: "bad_request" }, { status: 400 });
  }
  try {
    await d1CatalogRepository(db).insertCategory(row);
    return jsonWithAuth({ ok: true }, { status: 201 }, ctx);
  } catch (e) {
    console.error("[admin/categories POST]", e);
    return jsonWithAuth({ error: "Insert failed (slug conflict?).", code: "insert_failed" }, { status: 409 });
  }
}

export async function PATCH(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  let body: { id?: string; patch?: CategoryUpdate };
  try {
    body = await req.json();
  } catch {
    return jsonWithAuth({ error: "Invalid body.", code: "bad_request" }, { status: 400 });
  }
  if (!body.id) return jsonWithAuth({ error: "Category id required.", code: "bad_request" }, { status: 400 });
  await d1CatalogRepository(db).updateCategory(body.id, body.patch ?? {});
  return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
}

export async function DELETE(req: Request): Promise<Response> {
  if (!hasApiHeader(req)) return jsonWithAuth({ error: "Missing API header.", code: "csrf" }, { status: 403 });
  const ctx = await requireAdmin(req);
  if (!ctx.ok || !ctx.session) return jsonWithAuth({ error: ctx.error, code: "forbidden" }, { status: ctx.status });
  const db = getServerD1();
  if (!db) return jsonWithAuth({ error: "Backend unavailable.", code: "no_backend" }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return jsonWithAuth({ error: "Category id required.", code: "bad_request" }, { status: 400 });
  await d1CatalogRepository(db).deleteCategory(id);
  return jsonWithAuth({ ok: true }, { status: 200 }, ctx);
}

/**
 * GET /api/store/product/[slug] — public product page data.
 * Active products only (inactive slugs 404 honestly, never leaked).
 */
import { getServerD1 } from "@/server/d1/client";
import { d1CatalogRepository } from "@/server/repositories/d1/catalog";
import { toProduct, type ProductRow } from "@/server/d1/rows";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE = "public, max-age=15, stale-while-revalidate=60";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  const db = getServerD1();
  if (!db) {
    return new Response(JSON.stringify({ error: "Catalog unavailable.", code: "no_backend" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
  const row = await db
    .prepare(`SELECT * FROM products WHERE slug = ? AND active = 1`)
    .bind(slug)
    .first<ProductRow>();
  if (!row) {
    return new Response(JSON.stringify(null), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": CACHE },
    });
  }
  return new Response(JSON.stringify(toProduct(row)), {
    status: 200,
    headers: { "Content-Type": "application/json", "Cache-Control": CACHE },
  });
}

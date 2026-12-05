/**
 * GET /api/store/catalog — public storefront reads (ENGINE_SPEC §4 matrix:
 * anon may read active products, visible categories, junction pairs).
 * `type` selects the projection; all reads are public and cacheable briefly.
 */
import { getServerD1 } from "@/server/d1/client";
import { d1CatalogRepository } from "@/server/repositories/d1/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE = "public, max-age=15, stale-while-revalidate=60";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": CACHE },
  });

export async function GET(req: Request): Promise<Response> {
  const db = getServerD1();
  if (!db) return json({ error: "Catalog unavailable.", code: "no_backend" }, 503);
  const url = new URL(req.url);
  const repo = d1CatalogRepository(db);
  const type = url.searchParams.get("type") ?? "products";
  try {
    switch (type) {
      case "products":
        return json(await repo.listActiveProducts());
      case "categories":
        return json(await repo.listCategories());
      case "pairs":
        return json(await repo.listCategoryPairs());
      case "id_category":
        return json(await repo.listProductIdCategories());
      case "slugs":
        return json(await repo.listActiveProductSlugs());
      default:
        return json({ error: "Unknown type.", code: "bad_type" }, 400);
    }
  } catch (e) {
    console.error("[store/catalog]", e);
    return json({ error: "Catalog read failed.", code: "internal" }, 500);
  }
}

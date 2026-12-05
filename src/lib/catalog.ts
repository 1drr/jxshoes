import { queryOptions } from "@tanstack/react-query";
import { getRepositories } from "@/server/repositories";
import type { Category, Product, Review, ReviewWithProduct } from "@/server/repositories/types";
/** JSON value tree (kept local so the facade is provider-agnostic). */
type Json = string | number | boolean | null | Json[] | { [key: string]: Json | undefined };

export type { Review, ReviewWithProduct };

// JxShoes v2 — Phase 2.4: catalog query layer.
// A product's full category membership = products.category_id (primary)
// ∪ product_categories rows (additional). Every category-scoped read in the
// storefront/admin should go through the helpers below so multi-category
// products show up in BOTH places.

export type ProductCategoryPair = { product_id: string; category_id: string };

export const productCategoriesQuery = queryOptions({
  queryKey: ["product-categories"],
  queryFn: async () => (await getRepositories()).catalog.listCategoryPairs(),
});

/** Union membership: does this product belong to the category (primary or junction)? */
export const productInCategory = (
  product: Pick<Product, "id" | "category_id">,
  categoryId: string,
  pairs: ProductCategoryPair[],
) => product.category_id === categoryId || pairs.some((p) => p.product_id === product.id && p.category_id === categoryId);

/** All products visible under a category (primary ∪ additional). */
export const productsForCategory = (
  products: Product[],
  categoryId: string | null,
  pairs: ProductCategoryPair[],
) => (categoryId ? products.filter((p) => productInCategory(p, categoryId, pairs)) : products);

/** All category ids a product belongs to (primary + additional). */
export const categoryIdsOfProduct = (product: Pick<Product, "id" | "category_id">, pairs: ProductCategoryPair[]) => {
  const ids = pairs.filter((p) => p.product_id === product.id).map((p) => p.category_id);
  if (product.category_id) ids.unshift(product.category_id);
  return [...new Set(ids)];
};

/** Category count map (union) for admin badges — counts products, not junction rows. */
export const categoryCounts = (products: Product[], pairs: ProductCategoryPair[]) => {
  const counts = new Map<string, number>();
  for (const p of products) {
    for (const id of categoryIdsOfProduct(p, pairs)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
};

/** Related products: same category (primary ∪ junction), newest first, exclude self. */
export const relatedProducts = (product: Product, products: Product[], pairs: ProductCategoryPair[], limit = 4) => {
  const catIds = new Set(categoryIdsOfProduct(product, pairs));
  return products
    .filter((p) => p.id !== product.id && p.category_id && catIds.has(p.category_id))
    .sort((a, b) => Number(b.created_at > a.created_at) - Number(a.created_at > b.created_at))
    .slice(0, limit);
};

// ── Size charts ────────────────────────────────────────────────────────────

export type SizeChartRow = {
  size: string;
  chest: string;
  length: string;
  shoulder: string;
  sleeve: string;
};

/** Column headers for size-chart editor tables (shared by product & category admins). */
export const CHART_HEADER: Array<{ key: keyof SizeChartRow; label: string }> = [
  { key: "size", label: "Size" },
  { key: "chest", label: "Chest (in)" },
  { key: "length", label: "Length (in)" },
  { key: "shoulder", label: "Shoulder (in)" },
  { key: "sleeve", label: "Sleeve (in)" },
];

/** Rows → jsonb payload ({rows:[...]}); empty-size rows dropped, null when empty. */
export function serializeSizeChart(rows: SizeChartRow[] | null) {
  const clean = (rows ?? []).filter((r) => r.size.trim());
  return clean.length ? { rows: clean } : null;
}

/** Parse the per-product size_chart jsonb ({rows:[...]} or bare array) safely. */
export function parseSizeChart(v: Json | null | undefined): SizeChartRow[] | null {
  if (!v) return null;
  const rows = Array.isArray(v) ? v : typeof v === "object" && v && "rows" in v ? (v as { rows?: unknown }).rows : null;
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const chart: SizeChartRow[] = [];
  for (const r of rows) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const size = String(o.size ?? "").trim();
    if (!size) continue;
    const s = (k: string) => (o[k] == null ? "" : String(o[k]).trim());
    chart.push({ size, chest: s("chest"), length: s("length"), shoulder: s("shoulder"), sleeve: s("sleeve") });
  }
  return chart.length ? chart : null;
}

// ── Reviews ────────────────────────────────────────────────────────────────

export const productReviewsQuery = (productId: string) =>
  queryOptions({
    queryKey: ["reviews", productId],
    queryFn: async () => (await getRepositories()).reviews.productReviews(productId),
  });

export const reviewStats = (reviews: Review[]) => {
  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  return { count, avg: Math.round(avg * 10) / 10 };
};

export const reviewDistribution = (reviews: Review[]) => {
  const dist = [0, 0, 0, 0, 0]; // [1★..5★]
  for (const r of reviews) dist[r.rating - 1] = (dist[r.rating - 1] ?? 0) + 1;
  return dist;
};

/** Homepage marquee — the newest real reviews with product names (never fabricated). */
export const latestReviewsQuery = queryOptions({
  queryKey: ["reviews-latest"],
  staleTime: 60_000,
  queryFn: async () => (await getRepositories()).reviews.latestReviews(10),
});

/** Honest aggregate for the homepage — real count/avg from the reviews table. */
export const publicReviewStatsQuery = queryOptions({
  queryKey: ["review-stats"],
  staleTime: 60_000,
  queryFn: async () => (await getRepositories()).reviews.reviewStats(),
});

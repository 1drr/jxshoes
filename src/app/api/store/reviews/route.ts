/**
 * GET /api/store/reviews — public review reads: per-product (approved only),
 * latest-with-product for the homepage marquee, and honest aggregates.
 */
import { getServerD1 } from "@/server/d1/client";
import { d1ReviewsRepository } from "@/server/repositories/d1/reviews-coupons";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CACHE = "public, max-age=30, stale-while-revalidate=120";

export async function GET(req: Request): Promise<Response> {
  const db = getServerD1();
  if (!db) {
    return new Response(JSON.stringify({ error: "Reviews unavailable.", code: "no_backend" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
  const url = new URL(req.url);
  const repo = d1ReviewsRepository(db);
  const headers = { "Content-Type": "application/json", "Cache-Control": CACHE };
  try {
    const product = url.searchParams.get("product");
    if (product) return new Response(JSON.stringify(await repo.productReviews(product)), { headers });
    const latest = url.searchParams.get("latest");
    if (latest) {
      return new Response(JSON.stringify(await repo.latestReviews(Math.min(50, Number(latest) || 10))), { headers });
    }
    if (url.searchParams.get("stats")) {
      return new Response(JSON.stringify(await repo.reviewStats()), { headers });
    }
    const productStats = url.searchParams.get("product_stats");
    if (productStats) {
      return new Response(JSON.stringify(await repo.productReviewStats(productStats)), { headers });
    }
    return new Response(JSON.stringify({ error: "Unknown query." }), { status: 400, headers });
  } catch (e) {
    console.error("[store/reviews]", e);
    return new Response(JSON.stringify({ error: "Review read failed." }), { status: 500, headers });
  }
}

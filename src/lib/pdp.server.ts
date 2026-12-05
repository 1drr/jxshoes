import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// JxShoes v2 — Phase 6.2: server-side reads for PDP metadata & JSON-LD.
// Public anon client only — no secrets reach the client bundle.

export type PdpProduct = Database["public"]["Tables"]["products"]["Row"];

export function anonClient() {
  const url = process.env["NEXT_PUBLIC_SUPABASE_URL"] || process.env["SUPABASE_URL"];
  const key =
    process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
    process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ||
    process.env["SUPABASE_PUBLISHABLE_KEY"] ||
    process.env["SUPABASE_ANON_KEY"];
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function fetchProductForMeta(slug: string): Promise<PdpProduct | null> {
  const db = anonClient();
  if (!db) return null;
  const { data } = await db
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  return (data as PdpProduct) ?? null;
}

export async function fetchReviewAggregate(productId: string): Promise<{ count: number; avg: number | null }> {
  const db = anonClient();
  if (!db) return { count: 0, avg: null };
  const { data: reviews } = await db
    .from("reviews")
    .select("rating")
    .eq("product_id", productId)
    .limit(200);
  if (!reviews || reviews.length === 0) return { count: 0, avg: null };
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  return { count: reviews.length, avg: Math.round(avg * 10) / 10 };
}

export async function fetchCategoryForMeta(categoryId: string | null): Promise<{ name: string; slug: string } | null> {
  if (!categoryId) return null;
  const db = anonClient();
  if (!db) return null;
  const { data } = await db.from("categories").select("name, slug").eq("id", categoryId).maybeSingle();
  return (data as { name: string; slug: string } | null) ?? null;
}

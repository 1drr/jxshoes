/**
 * Supabase-backed settings, reviews, coupons repositories (engine baseline).
 */
import { supabase } from "@/integrations/supabase/client";
import type {
  CouponsRepository,
  PublicStoreSettings,
  ReviewsRepository,
  SettingsRepository,
} from "../types";

export function supabaseSettingsRepository(): SettingsRepository {
  return {
    async publicStoreSettings() {
      const { data, error } = await supabase.rpc("public_store_settings");
      if (error) throw error;
      return ((data?.[0] ?? null) as PublicStoreSettings | null);
    },

    async adminSettings() {
      const { data, error } = await supabase.from("settings").select("*").eq("id", 1).single();
      if (error) throw error;
      return data ?? null;
    },

    async updateSettings(patch) {
      const { error } = await supabase.from("settings").update(patch).eq("id", 1);
      if (error) throw error;
    },
  };
}

export function supabaseReviewsRepository(): ReviewsRepository {
  return {
    async productReviews(productId) {
      const { data, error } = await supabase
        .from("reviews")
        .select("id, product_id, rating, title, body, author_name, location, verified, created_at")
        .eq("product_id", productId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Awaited<ReturnType<ReviewsRepository["productReviews"]>>;
    },

    async latestReviews(limit) {
      const { data, error } = await supabase
        .from("reviews")
        .select(
          "id, product_id, rating, title, body, author_name, location, verified, created_at, products(name, slug)"
        )
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as unknown as Awaited<ReturnType<ReviewsRepository["latestReviews"]>>;
    },

    async reviewStats() {
      const { data, error } = await supabase.rpc("public_review_stats");
      if (error) throw error;
      const row = data?.[0];
      return row ? { total: Number(row.total), avg_rating: Number(row.avg_rating) } : null;
    },

    async productReviewStats(productId) {
      const { data } = await supabase
        .from("reviews")
        .select("rating")
        .eq("product_id", productId)
        .limit(200);
      if (!data || data.length === 0) return { count: 0, avg: null };
      const avg = data.reduce((s, r) => s + r.rating, 0) / data.length;
      return { count: data.length, avg: Math.round(avg * 10) / 10 };
    },

    async listAdminReviews() {
      const { data, error } = await supabase
        .from("reviews")
        .select(
          "id, product_id, rating, title, body, author_name, location, verified, approved, created_at, products(name, slug)"
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Awaited<ReturnType<ReviewsRepository["listAdminReviews"]>>;
    },

    async updateReview(id, patch) {
      const { error } = await supabase.from("reviews").update(patch).eq("id", id);
      if (error) throw error;
    },

    async deleteReview(id) {
      const { error } = await supabase.from("reviews").delete().eq("id", id);
      if (error) throw error;
    },
  };
}

export function supabaseCouponsRepository(): CouponsRepository {
  return {
    async listCoupons() {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },

    async upsertCoupon(row) {
      const { id, ...rest } = row;
      const result =
        id != null
          ? await supabase.from("coupons").update(rest).eq("id", id)
          : await supabase.from("coupons").insert(rest);
      if (result.error) {
        const e = new Error(result.error.message) as Error & { code?: string };
        e.code = result.error.code;
        throw e;
      }
    },

    async deleteCoupon(id) {
      const { error } = await supabase.from("coupons").delete().eq("id", id);
      if (error) throw error;
    },
  };
}

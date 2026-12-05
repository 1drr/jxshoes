/**
 * Supabase-backed catalog repository (engine baseline).
 * Isomorphic: uses the anon client (RLS-enforced) both in the browser and on
 * the server. G2 replaces this file with a D1 implementation; the interface
 * in ../types.ts is the contract.
 */
import { supabase } from "@/integrations/supabase/client";
import type { CatalogRepository } from "../types";

const BUCKET = "product-images";

export function supabaseCatalogRepository(): CatalogRepository {
  return {
    async listActiveProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },

    async listAllProducts() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },

    async listProductIdCategories() {
      const { data } = await supabase.from("products").select("id, category_id");
      return (data ?? []) as Array<{ id: string; category_id: string | null }>;
    },

    async getProductBySlug(slug) {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("active", true)
        .maybeSingle();
      if (error) throw error;
      return data ?? null;
    },

    async insertProduct(row) {
      const { data, error } = await supabase
        .from("products")
        .insert(row)
        .select("id")
        .single();
      if (error) throw error;
      return { id: data.id };
    },

    async updateProduct(id, patch) {
      const { error } = await supabase.from("products").update(patch).eq("id", id);
      if (error) throw error;
    },

    async deleteProduct(id) {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },

    async listProductCategoryIds(productId) {
      const { data, error } = await supabase
        .from("product_categories")
        .select("category_id")
        .eq("product_id", productId);
      if (error) throw error;
      return (data ?? []).map((r) => r.category_id as string);
    },

    async setProductCategories(productId, toAdd, toRemove) {
      if (toRemove.length) {
        const { error } = await supabase
          .from("product_categories")
          .delete()
          .eq("product_id", productId)
          .in("category_id", toRemove);
        if (error) throw error;
      }
      if (toAdd.length) {
        const { error } = await supabase
          .from("product_categories")
          .insert(toAdd.map((category_id) => ({ product_id: productId, category_id })));
        if (error) throw error;
      }
    },

    async listCategoryPairs() {
      const { data, error } = await supabase
        .from("product_categories")
        .select("product_id, category_id");
      if (error) throw error;
      return (data ?? []) as Array<{ product_id: string; category_id: string }>;
    },

    async listCategories() {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data ?? [];
    },

    async getCategoryById(id) {
      const { data } = await supabase
        .from("categories")
        .select("name, slug")
        .eq("id", id)
        .maybeSingle();
      return (data as { name: string; slug: string } | null) ?? null;
    },

    async listActiveProductSlugs() {
      const slugs: string[] = [];
      const pageSize = 1000;
      for (let offset = 0; ; ) {
        const { data, error } = await supabase
          .from("products")
          .select("slug")
          .eq("active", true)
          .order("id")
          .range(offset, offset + pageSize - 1);
        if (error) throw error;
        if (!data || data.length === 0) break;
        slugs.push(...data.map((row) => row.slug));
        offset += data.length;
      }
      return slugs;
    },

    async insertCategory(row) {
      const { error } = await supabase.from("categories").insert(row);
      if (error) throw error;
    },

    async updateCategory(id, patch) {
      const { error } = await supabase.from("categories").update(patch).eq("id", id);
      if (error) throw error;
    },

    async deleteCategory(id) {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw error;
    },

    async listMediaUsage() {
      const [prods, cats] = await Promise.all([
        supabase.from("products").select("images"),
        supabase.from("categories").select("image_url"),
      ]);
      const productImages: string[] = [];
      (prods.data ?? []).forEach((p: { images: string[] | null }) => {
        (p.images ?? []).forEach((u) => u && productImages.push(u));
      });
      const categoryImages: string[] = [];
      (cats.data ?? []).forEach((c: { image_url: string | null }) => {
        if (c.image_url) categoryImages.push(c.image_url);
      });
      return { productImages, categoryImages };
    },
  };
}

export { BUCKET };

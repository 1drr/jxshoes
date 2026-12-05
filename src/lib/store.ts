import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  DEFAULT_SOCIAL_USERNAMES as BRAND_DEFAULT_SOCIALS,
  LOGO_FALLBACK,
} from "@/lib/brand-defaults";

export type Product = Database["public"]["Tables"]["products"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];

export const taka = (n: number | string) => `BDT ${Number(n).toLocaleString("en-BD")}`;

export const finalPrice = (p: Pick<Product, "price" | "sale_price">) =>
  Number(p.sale_price ?? p.price);

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async () => {
    const { data, error } = await supabase.from("categories").select("*").order("sort_order");
    if (error) throw error;
    return data;
  },
});

export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("settings").select("*").eq("id", 1).single();
    if (error) throw error;
    return data;
  },
});

/** Shopper-safe settings (delivery charges, pixel id) via a narrow RPC; full settings are admin-only. */
export const publicSettingsQuery = queryOptions({
  queryKey: ["public-settings"],
  staleTime: 60_000, // header/footer/hero read this on every page — keep it light
  queryFn: async () => {
    // Merged view (Supabase RPC ∪ D1 brand row) — the panel writes 0009 brand
    // fields to D1, so the storefront API is the only source that has them.
    try {
      const res = await fetch("/api/public/settings");
      if (res.ok) {
        const merged = (await res.json()) as Partial<PublicStoreSettings>;
        if (Object.keys(merged).length) return merged;
      }
    } catch {
      // network hiccup — fall through to the legacy RPC below
    }
    const { data, error } = await supabase.rpc("public_store_settings");
    if (error) throw error;
    return data?.[0] ?? null;
  },
});

/** Public-safe brand/media/customer-care fields served by public_store_settings(). */
export type PublicStoreSettings =
  Database["public"]["Functions"]["public_store_settings"]["Returns"][number];

/** Fallbacks used until the owner fills values in the admin panel (or RPC/migration lags). */
export const DEFAULT_SOCIAL_USERNAMES = BRAND_DEFAULT_SOCIALS;

const stripAt = (u: string) => u.trim().replace(/^@+/, "");
const handle = (u: string | null | undefined) => (u && u.trim() ? stripAt(u) : "");

/** Build profile URLs from panel usernames; entries without a username are null
 *  (no invented defaults) so the footer hides them. */
export const socialUrls = (s: Partial<PublicStoreSettings> | null | undefined) => {
  const fb = handle(s?.facebook_username) || DEFAULT_SOCIAL_USERNAMES.facebook_username;
  const ig = handle(s?.instagram_username) || DEFAULT_SOCIAL_USERNAMES.instagram_username;
  const tt = handle(s?.tiktok_username) || DEFAULT_SOCIAL_USERNAMES.tiktok_username;
  return {
    facebook: fb ? `https://facebook.com/${fb}` : null,
    instagram: ig ? `https://instagram.com/${ig}` : null,
    tiktok: tt ? `https://tiktok.com/@${tt}` : null,
  };
};

/** Site logo with graceful fallback chain: panel logo → bundled wordmark PNG → null (text wordmark). */
export const logoSrc = (s: Partial<PublicStoreSettings> | null | undefined) =>
  s?.logo_url?.trim() || LOGO_FALLBACK;

/** Cache-busted favicon URL so panel swaps show up without CDN staleness. */
export const faviconSrc = (s: Partial<PublicStoreSettings> | null | undefined, bumpedAt?: string) => {
  const src = s?.favicon_url?.trim();
  if (!src) return "/favicon.png";
  return bumpedAt ? `${src}${src.includes("?") ? "&" : "?"}v=${encodeURIComponent(bumpedAt)}` : src;
};

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

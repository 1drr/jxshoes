import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { sitemapProductSlugs } from "@/lib/sitemap-products";
import { siteUrl } from "@/lib/brand-defaults";

const BASE_URL = siteUrl();

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}`, lastModified: new Date() },
    { url: `${BASE_URL}/shop`, lastModified: new Date() },
    { url: `${BASE_URL}/style-finder`, lastModified: new Date() },
    { url: `${BASE_URL}/track-order`, lastModified: new Date() },
    { url: `${BASE_URL}/about`, lastModified: new Date() },
    { url: `${BASE_URL}/contact`, lastModified: new Date() },
    { url: `${BASE_URL}/faq`, lastModified: new Date() },
    { url: `${BASE_URL}/shipping`, lastModified: new Date() },
    { url: `${BASE_URL}/returns`, lastModified: new Date() },
    { url: `${BASE_URL}/size-guide`, lastModified: new Date() },
    { url: `${BASE_URL}/privacy`, lastModified: new Date() },
    { url: `${BASE_URL}/terms`, lastModified: new Date() },
    { url: `${BASE_URL}/cookies`, lastModified: new Date() },
    { url: `${BASE_URL}/sitemap`, lastModified: new Date() },
  ];

  try {
    const key =
      process.env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
      process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ||
      process.env["SUPABASE_PUBLISHABLE_KEY"] ||
      process.env["SUPABASE_ANON_KEY"];
    const url = process.env["NEXT_PUBLIC_SUPABASE_URL"] || process.env["SUPABASE_URL"];

    if (key && url) {
      const client = createClient<Database>(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const slugs = await sitemapProductSlugs(client);
      const productRoutes: MetadataRoute.Sitemap = slugs.map((slug) => ({
        url: `${BASE_URL}/product/${slug}`,
        lastModified: new Date(),
      }));
      const { data: cats } = await client
        .from("categories")
        .select("slug")
        .order("sort_order");
      const categoryRoutes: MetadataRoute.Sitemap = (cats ?? []).map((c) => ({
        url: `${BASE_URL}/shop?category=${c.slug}`,
        lastModified: new Date(),
      }));
      return [...staticRoutes, ...categoryRoutes, ...productRoutes];
    }
  } catch (e) {
    console.error("Failed to fetch product slugs for sitemap:", e);
  }

  return staticRoutes;
}

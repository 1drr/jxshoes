import type { MetadataRoute } from "next";
import { getRepositories } from "@/server/repositories";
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
    const repo = await getRepositories();
    const [slugs, cats] = await Promise.all([
      repo.catalog.listActiveProductSlugs(),
      repo.catalog.listCategories(),
    ]);
    const productRoutes: MetadataRoute.Sitemap = slugs.map((slug) => ({
      url: `${BASE_URL}/product/${slug}`,
      lastModified: new Date(),
    }));
    const categoryRoutes: MetadataRoute.Sitemap = cats.map((c) => ({
      url: `${BASE_URL}/shop?category=${c.slug}`,
      lastModified: new Date(),
    }));
    return [...staticRoutes, ...categoryRoutes, ...productRoutes];
  } catch (e) {
    console.error("Failed to fetch catalog for sitemap:", e);
  }

  return staticRoutes;
}

import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";
import { sitemapProductSlugs } from "@/lib/sitemap-products";
import type { Database } from "@/integrations/supabase/types";

describe("Sitemap", () => {
  it("includes public pages but never the private subtree or checkout", () => {
    const root = createRootRoute({ staticData: { sitemap: false } });
    const shop = createRoute({ getParentRoute: () => root, path: "shop", staticData: { sitemap: true } });
    const checkout = createRoute({ getParentRoute: () => root, path: "checkout", staticData: { sitemap: false } });
    const admin = createRoute({ getParentRoute: () => root, path: "admin", staticData: { sitemap: "exclude-subtree" } });
    const orders = createRoute({ getParentRoute: () => admin, path: "orders", staticData: { sitemap: true } });
    const router = createRouter({ routeTree: root.addChildren([shop, checkout, admin.addChildren([orders])]) });
    expect(sitemapStaticPaths(router)).toEqual(["/shop"]);
  });

  it("uses the public origin and omits invented lastmod values", () => {
    const xml = sitemapXML("https://example.com", [{ path: "/shop" }]);
    expect(xml).toContain("<loc>https://example.com/shop</loc>");
    expect(xml).not.toContain("lastmod");
  });

  function publicClient(fetcher: typeof fetch) {
    return createClient<Database>("https://catalog.example.com", "public-test-key", {
      auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetcher },
    });
  }

  it("continues across batches using active products and unique ordering", async () => {
    const requests: string[] = [];
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      requests.push(String(input));
      const rows = requests.length === 1 ? [{ slug: "tee" }, { slug: "polo" }] : requests.length === 2 ? [{ slug: "henley" }] : [];
      return new Response(JSON.stringify(rows), { headers: { "Content-Type": "application/json" } });
    });
    expect(await sitemapProductSlugs(publicClient(fetcher))).toEqual(["tee", "polo", "henley"]);
    expect(requests).toHaveLength(3);
    expect(requests[1]).toContain("offset=2");
    expect(requests[0]).toContain("active=eq.true");
    expect(requests[0]).toContain("order=id.asc");
  });

  it("rejects a later failed batch instead of returning partial catalog", async () => {
    let count = 0;
    const fetcher = vi.fn(async () => {
      count += 1;
      return count === 1
        ? new Response('[{"slug":"tee"}]', { headers: { "Content-Type": "application/json" } })
        : new Response('{"message":"catalog failure"}', { status: 403, headers: { "Content-Type": "application/json" } });
    });
    await expect(sitemapProductSlugs(publicClient(fetcher))).rejects.toMatchObject({ message: "catalog failure" });
  });
});
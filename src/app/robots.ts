import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/brand-defaults";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/auth", "/cart", "/checkout", "/pay", "/order-success"],
      },
    ],
    sitemap: siteUrl("sitemap.xml"),
  };
}

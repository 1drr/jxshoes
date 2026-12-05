// JxShoes — server wrapper for the product page.
// SEO surfaces (title, description ≤155, canonical, og:image = the product's
// own photo, Product + BreadcrumbList JSON-LD) are server-rendered; the
// interactive UI stays client-side in ProductDetail.

import type { Metadata } from "next";
import { ProductDetail } from "./ProductDetail";
import { fetchCategoryForMeta, fetchProductForMeta, fetchReviewAggregate } from "@/lib/pdp.server";
import { DEFAULT_BRAND_NAME, siteUrl } from "@/lib/brand-defaults";

type Props = { params: Promise<{ slug: string }> };

const BASE_URL = siteUrl();

function plainDescription(html: string): string {
  return html
    .replace(/Customer Feedback:[\s\S]*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await fetchProductForMeta(slug);
  if (!p) return { title: "Product not found", robots: { index: false, follow: false } };

  const desc = plainDescription(p.description).slice(0, 155);
  const image = p.images?.[0];

  return {
    title: p.name,
    description: desc || undefined,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: {
      type: "website",
      title: p.name,
      description: desc || undefined,
      url: `${BASE_URL}/product/${p.slug}`,
      images: image ? [{ url: image, alt: p.name }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: p.name,
      description: desc || undefined,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await fetchProductForMeta(slug);

  let jsonLd: unknown[] = [];
  if (p) {
    const [agg, category] = await Promise.all([
      fetchReviewAggregate(p.id),
      fetchCategoryForMeta(p.category_id),
    ]);

    const productJsonLd: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      description: plainDescription(p.description).slice(0, 300) || undefined,
      image: p.images?.length ? p.images : undefined,
      sku: p.slug,
      brand: { "@type": "Brand", name: DEFAULT_BRAND_NAME },
      offers: {
        "@type": "Offer",
        url: `${BASE_URL}/product/${p.slug}`,
        priceCurrency: "BDT",
        price: Number(p.sale_price ?? p.price),
        availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
      },
    };
    if (agg.count > 0 && agg.avg != null) {
      productJsonLd.aggregateRating = {
        "@type": "AggregateRating",
        ratingValue: agg.avg,
        reviewCount: agg.count,
      };
    }

    const crumbItems: Array<Record<string, unknown>> = [
      { "@type": "ListItem", position: 1, name: "Home", item: BASE_URL },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${BASE_URL}/shop` },
    ];
    let next = 3;
    if (category) {
      crumbItems.push({
        "@type": "ListItem",
        position: next++,
        name: category.name,
        item: `${BASE_URL}/shop?category=${category.slug}`,
      });
    }
    crumbItems.push({ "@type": "ListItem", position: next, name: p.name });

    const breadcrumbJsonLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbItems,
    };

    jsonLd = [productJsonLd, breadcrumbJsonLd];
  }

  return (
    <>
      {jsonLd.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProductDetail slug={slug} />
    </>
  );
}

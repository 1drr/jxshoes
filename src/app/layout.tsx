import type { Metadata } from "next";
import "@/styles.css";
import { Providers } from "@/components/providers";
import { getPublicSettings } from "@/lib/settings.server";
import { faviconSrc, socialUrls } from "@/lib/store";
import { DEFAULT_BRAND_NAME, DEFAULT_TAGLINE, OG_IMAGE_FALLBACK, siteUrl } from "@/lib/brand-defaults";

/** Global metadata is settings-driven: brand name, tagline, OG image, favicon, GSC verification. */
/**
 * GLOBAL RULE 4 / ENGINE_SPEC §17.1: brand settings must never bake into
 * static HTML at build time. Route-segment revalidation keeps prerendered
 * pages fresh (metadata + server-rendered brand) within 60s of an admin
 * settings write — no redeploy needed. Client chrome (header/footer/hero)
 * reads /api/public/settings live.
 */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getPublicSettings();
  const brandName = s?.brand_name?.trim() || DEFAULT_BRAND_NAME;
  const description =
    `${brandName} — ${s?.tagline?.trim() || DEFAULT_TAGLINE} ` +
    `Shop shoes online with cash on delivery across Bangladesh.`;
  const ogImage = s?.default_og_url?.trim() || OG_IMAGE_FALLBACK;
  const gsc = s?.gsc_verification?.trim();

  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: `${brandName} — Online Shoe Store in Bangladesh`,
      template: `%s | ${brandName}`,
    },
    description,
    openGraph: {
      type: "website",
      siteName: brandName,
      title: brandName,
      description,
      images: [{ url: ogImage }],
    },
    twitter: {
      card: "summary_large_image",
      title: brandName,
      description,
      images: [ogImage],
    },
    icons: {
      icon: faviconSrc(s),
      apple: "/apple-touch-icon.png",
    },
    verification: gsc ? { google: gsc } : undefined,
  };
}

/** Server-rendered Organization + WebSite structured data (sameAs = panel socials). */
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const s = await getPublicSettings();
  const brandName = s?.brand_name?.trim() || DEFAULT_BRAND_NAME;
  const hotline = s?.hotline_phone?.trim();
  const urls = socialUrls(s);
  const sameAs = [urls.facebook, urls.instagram, urls.tiktok].filter((u): u is string => Boolean(u));
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brandName,
    url: siteUrl(),
    logo: s?.logo_url?.trim() ? s.logo_url.trim() : siteUrl(OG_IMAGE_FALLBACK),
    ...(hotline
      ? { contactPoint: [{ "@type": "ContactPoint", telephone: hotline, contactType: "customer service", areaServed: "BD", availableLanguage: ["bn", "en"] }] }
      : {}),
    sameAs,
  };
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brandName,
    url: siteUrl(),
  };

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@300;400;600;800&family=Hind+Siliguri:wght@400;500;600;700&family=Manrope:wght@400;500;600;700&display=swap"
        />
        <script
          type="application/ld+json"
          // Structured data is built from panel-controlled settings only.
          dangerouslySetInnerHTML={{ __html: JSON.stringify([orgJsonLd, websiteJsonLd]) }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

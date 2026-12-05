import type { Metadata } from "next";
import "@/styles.css";
import { Providers } from "@/components/providers";
import { getPublicSettings } from "@/lib/settings.server";
import { faviconSrc, socialUrls } from "@/lib/store";

/** Global metadata is settings-driven: brand name, tagline, OG image, favicon, GSC verification. */
export async function generateMetadata(): Promise<Metadata> {
  const s = await getPublicSettings();
  const brandName = s?.brand_name?.trim() || "MEGHRO";
  const description =
    `${brandName} — ${s?.tagline?.trim() || "Everyday comfort clothing, made in Bangladesh."} ` +
    `Premium everyday t-shirts, polos and henleys. Cash on delivery across Bangladesh.`;
  const ogImage = s?.default_og_url?.trim() || "/brand/og-cover.jpg";
  const gsc = s?.gsc_verification?.trim();

  return {
    metadataBase: new URL("https://meghro.com"),
    title: {
      default: `${brandName} — T-Shirts, Polos & Henleys in Bangladesh`,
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
  const brandName = s?.brand_name?.trim() || "MEGHRO";
  const hotline = s?.hotline_phone?.trim();
  const urls = socialUrls(s);
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brandName,
    url: "https://meghro.com",
    logo: s?.logo_url?.trim() ? s.logo_url.trim() : "https://meghro.com/brand/og-cover.jpg",
    ...(hotline
      ? { contactPoint: [{ "@type": "ContactPoint", telephone: hotline, contactType: "customer service", areaServed: "BD", availableLanguage: ["bn", "en"] }] }
      : {}),
    sameAs: [urls.facebook, urls.instagram, urls.tiktok],
  };
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brandName,
    url: "https://meghro.com",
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

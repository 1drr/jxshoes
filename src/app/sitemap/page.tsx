import Link from "next/link";
import {
  Compass,
  ShoppingBag,
  Sparkles,
  HelpCircle,
  Shield,
  FileCode2,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { DEFAULT_BRAND_NAME, DEFAULT_CONTACT_EMAIL } from "@/lib/brand-defaults";

export const metadata = {
  title: `HTML Sitemap — ${DEFAULT_BRAND_NAME}`,
  description: `Navigate all pages, categories, customer support guides, and legal policies on ${DEFAULT_BRAND_NAME}.`,
};

const siteSections = [
  {
    title: "Apparel Categories & Collections",
    icon: ShoppingBag,
    description: "Browse 100% combed cotton everyday apparel engineered for Bangladesh.",
    links: [
      { name: "Full Catalog & All Products", href: "/shop" },
      { name: "Men's Everyday Essentials", href: "/shop?category=men" },
      { name: "Women's Relaxed Cuts", href: "/shop?category=women" },
      { name: "Unisex Oversized & Streetwear", href: "/shop?category=unisex" },
      { name: "Pique & Luxury Polo Shirts", href: "/shop?category=polo" },
      { name: "Classic 3-Button Henleys", href: "/shop?category=henley" },
      { name: "Premium Combed T-Shirts", href: "/shop?category=t-shirts" },
    ],
  },
  {
    title: "Shopping Tools & Tracking",
    icon: Sparkles,
    description: "Interactive tools to personalize your fit and track your parcels.",
    links: [
      { name: "AI Style Finder & Recommender", href: "/style-finder" },
      { name: "Live Order Tracking (Phone + Order #)", href: "/track-order" },
      { name: "View Shopping Bag", href: "/cart" },
      { name: "Fast Guest Checkout", href: "/checkout" },
      { name: "Apparel Size Chart & Fit Guide", href: "/size-guide" },
    ],
  },
  {
    title: "Customer Support & Logistics",
    icon: HelpCircle,
    description: "Order delivery timelines, bKash verification, and exchange procedures.",
    links: [
      { name: "Help Center & FAQ", href: "/faq" },
      { name: "Contact Customer Care Desk", href: "/contact" },
      { name: "Nationwide Shipping & Delivery Times", href: "/shipping" },
      { name: "3-Day Size Return & Exchange Policy", href: "/returns" },
    ],
  },
  {
    title: "Company, Trust & Governance",
    icon: Shield,
    description: "Our craftsmanship philosophy, security practices, and legal documentation.",
    links: [
      { name: "About Us & Bangladeshi Craftsmanship", href: "/about" },
      { name: "Privacy Policy & Zero-Spam Commitment", href: "/privacy" },
      { name: "Terms of Service & Sales Agreement", href: "/terms" },
      { name: "Cookie Policy & Local Storage Controls", href: "/cookies" },
    ],
  },
];

export default function SitemapPage() {
  return (
    <StoreLayout>
      {/* 1. HERO HEADER */}
      <section className="bg-accent/30 py-12 md:py-16 border-b">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Navigation Index
          </p>
          <h1 className="mt-3 font-display text-5xl font-extrabold uppercase tracking-tight text-primary md:text-6xl">
            Site Directory
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-foreground/80 md:text-base">
            Easily locate any department, shopping tool, sizing chart, policy, or customer care resource across {DEFAULT_BRAND_NAME}.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <FileCode2 className="size-4 text-primary" />
            <span>Search crawler feed:</span>
            <Link
              href="/sitemap.xml"
              target="_blank"
              className="inline-flex items-center gap-1 font-mono text-primary underline underline-offset-2 hover:opacity-80"
            >
              /sitemap.xml <ExternalLink className="size-3" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. SITEMAP SECTIONS GRID */}
      <section className="mx-auto max-w-5xl px-4 py-12 md:py-16">
        <div className="grid gap-8 md:grid-cols-2">
          {siteSections.map((section) => {
            const Icon = section.icon;
            return (
              <div
                key={section.title}
                className="flex flex-col rounded-xl border bg-card p-6 shadow-sm transition hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-accent text-primary">
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
                      {section.title}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {section.description}
                    </p>
                  </div>
                </div>

                <ul className="mt-6 divide-y divide-border/60 text-sm">
                  {section.links.map((link) => (
                    <li key={link.href} className="py-2.5 first:pt-0 last:pb-0">
                      <Link
                        href={link.href}
                        className="group flex items-center justify-between text-foreground/85 transition hover:text-primary hover:font-medium"
                      >
                        <span>{link.name}</span>
                        <ArrowRight className="size-3.5 text-muted-foreground/60 transition group-hover:translate-x-1 group-hover:text-primary" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* 3. FOOTNOTE CALLOUT */}
        <div className="mt-12 rounded-xl border bg-accent/20 p-6 text-center text-xs text-muted-foreground">
          <p className="font-semibold text-foreground uppercase tracking-wider">
            Need Direct Help Finding An Item?
          </p>
          <p className="mt-1">
            Our customer support team is available via the{" "}
            <Link href="/contact" className="text-primary font-medium underline">contact page</Link>{" "}
            {DEFAULT_CONTACT_EMAIL && (
              <>
                or email at{" "}
                <a href={`mailto:${DEFAULT_CONTACT_EMAIL}`} className="text-primary font-medium underline">
                  {DEFAULT_CONTACT_EMAIL}
                </a>
              </>
            )}
            .
          </p>
        </div>
      </section>
    </StoreLayout>
  );
}

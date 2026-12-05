"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCart } from "@/lib/cart";
import { categoriesQuery, logoSrc, publicSettingsQuery } from "@/lib/store";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

// Fallback while categories load (or if the query fails) — the live nav is
// DB-driven so admin-created/renamed categories never produce dead links.
const FALLBACK_CATEGORIES = [
  { href: "/shop?category=men", label: "Men" },
  { href: "/shop?category=women", label: "Women" },
  { href: "/shop?category=unisex", label: "Unisex" },
  { href: "/shop?category=polo", label: "Polo" },
  { href: "/shop?category=henley", label: "Henley" },
];

const STATIC_NAV = [
  { href: "/shop", label: "Shop All" },
  { href: "/style-finder", label: "AI Stylist" },
] as const;

export function SiteHeader() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { data: settings } = useQuery(publicSettingsQuery);
  const { data: cats } = useQuery({
    ...categoriesQuery,
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const nav = [
    ...STATIC_NAV.slice(0, 1),
    ...(cats && cats.length > 0
      ? cats.map((c) => ({ href: `/shop?category=${c.slug}`, label: c.name }))
      : FALLBACK_CATEGORIES),
    ...STATIC_NAV.slice(1),
  ];

  const brandName = settings?.brand_name?.trim() || DEFAULT_BRAND_NAME;
  const logo = logoSrc(settings);
  const [failedLogoSrc, setFailedLogoSrc] = useState<string | null>(null);
  const showLogoImage = logo && failedLogoSrc !== logo;

  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-sm">
      {/* Original Icy Mint announcement bar */}
      <div className="bg-accent py-1.5 text-center text-xs font-medium text-accent-foreground">
        Cash on Delivery all over Bangladesh
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <button
          className="md:hidden"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? (
            <X className="size-6" strokeWidth={1.5} />
          ) : (
            <Menu className="size-6" strokeWidth={1.5} />
          )}
        </button>

        <Link href="/" className="flex items-center">
          {showLogoImage && (
            <img
              key={logo}
              src={logo}
              alt={brandName}
              className="h-7 w-auto object-contain md:h-9"
              onError={() => setFailedLogoSrc(logo)}
            />
          )}
          <span
            className={`${showLogoImage ? "hidden" : ""} font-display text-2xl font-light tracking-[0.2em] text-primary-foreground md:text-3xl`}
          >
            {brandName}
          </span>
        </Link>

        <nav className="hidden gap-7 text-sm font-semibold uppercase tracking-wider md:flex">
          <Link
            href="/"
            className={`opacity-90 hover:opacity-100 ${
              pathname === "/" ? "underline underline-offset-8 opacity-100" : ""
            }`}
          >
            Home
          </Link>
          {nav.map((n) => (
            <Link
              key={n.label}
              href={n.href}
              className={`opacity-90 hover:opacity-100 ${
                pathname === n.href ? "underline underline-offset-8 opacity-100" : ""
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <Link href="/cart" className="relative" aria-label="Cart">
          <ShoppingBag className="size-6" strokeWidth={1.5} />
          {count > 0 && (
            <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-primary-foreground text-[10px] font-bold text-primary">
              {count}
            </span>
          )}
        </Link>
      </div>

      {open && (
        <nav className="flex flex-col border-t border-sidebar-border px-4 pb-4 md:hidden">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="py-3 text-sm font-semibold uppercase tracking-wider"
          >
            Home
          </Link>
          {nav.map((n) => (
            <Link
              key={n.label}
              href={n.href}
              onClick={() => setOpen(false)}
              className="py-3 text-sm font-semibold uppercase tracking-wider"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

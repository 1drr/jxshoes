"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Facebook, Instagram, Music2, Phone, Mail } from "lucide-react";
import { publicSettingsQuery, socialUrls, logoSrc } from "@/lib/store";
import { DEFAULT_BRAND_NAME, DEFAULT_TAGLINE } from "@/lib/brand-defaults";

export function SiteFooter() {
  const { data: settings } = useQuery(publicSettingsQuery);
  const [logoFailed, setLogoFailed] = useState(false);

  const brandName = settings?.brand_name?.trim() || DEFAULT_BRAND_NAME;
  const tagline = settings?.tagline?.trim() || DEFAULT_TAGLINE;
  const hotline = settings?.hotline_phone?.trim() || "";
  const email = settings?.contact_email?.trim() || "";
  const socials = socialUrls(settings);

  return (
    <footer className="mt-20 bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
        <div>
          {!logoFailed ? (
            <img
              src={logoSrc(settings)}
              alt={brandName}
              className="h-12 w-auto object-contain"
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <div className="font-display text-4xl font-light tracking-[0.2em]">{brandName}</div>
          )}
          <p className="mt-3 text-sm opacity-75">{tagline}</p>
          {(hotline || email) && (
            <div className="mt-5 space-y-1 text-xs opacity-70">
              {hotline && (
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5" /> {hotline}
                </p>
              )}
              {email && (
                <p className="flex items-center gap-2">
                  <Mail className="size-3.5" /> {email}
                </p>
              )}
            </div>
          )}
        </div>

        <div>
          <h4 className="mb-3 text-lg font-semibold">Shop</h4>
          <ul className="space-y-2 text-sm opacity-80">
            <li><Link href="/shop" className="hover:underline">All Products</Link></li>
            <li><Link href="/shop?category=men" className="hover:underline">Men</Link></li>
            <li><Link href="/shop?category=women" className="hover:underline">Women</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-lg font-semibold">Help & Info</h4>
          <ul className="space-y-2 text-sm opacity-80">
            <li><Link href="/about" className="hover:underline">About us</Link></li>
            <li><Link href="/contact" className="hover:underline">Contact us</Link></li>
            <li><Link href="/faq" className="hover:underline">FAQ</Link></li>
            <li><Link href="/size-guide" className="hover:underline">Size Guide</Link></li>
            <li><Link href="/track-order" className="hover:underline">Track order</Link></li>
            <li><Link href="/shipping" className="hover:underline">Shipping & Delivery</Link></li>
            <li><Link href="/returns" className="hover:underline">Return & Exchange</Link></li>
            <li><Link href="/privacy" className="hover:underline">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:underline">Terms of Service</Link></li>
            <li><Link href="/cookies" className="hover:underline">Cookie Policy</Link></li>
            <li><Link href="/sitemap" className="hover:underline">Sitemap</Link></li>
          </ul>
        </div>

        {socials.facebook || socials.instagram || socials.tiktok ? (
          <div>
            <h4 className="mb-3 text-lg font-semibold">Follow us</h4>
            <div className="flex gap-4">
              {socials.facebook && (
                <a href={socials.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="hover:opacity-80">
                  <Facebook className="size-5" strokeWidth={1.5} />
                </a>
              )}
              {socials.instagram && (
                <a href={socials.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:opacity-80">
                  <Instagram className="size-5" strokeWidth={1.5} />
                </a>
              )}
              {socials.tiktok && (
                <a href={socials.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok" className="hover:opacity-80">
                  <Music2 className="size-5" strokeWidth={1.5} />
                </a>
              )}
            </div>
            <p className="mt-4 text-xs opacity-70">
              Nationwide Cash on Delivery with bKash advance delivery fee.
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs opacity-70">
              Nationwide Cash on Delivery with bKash advance delivery fee.
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-sidebar-border py-5 text-center text-xs opacity-60">
        © {new Date().getFullYear()} {brandName}. All rights reserved.
      </div>
    </footer>
  );
}

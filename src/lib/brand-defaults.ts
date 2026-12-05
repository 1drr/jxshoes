/**
 * JxShoes brand defaults — the single source of every brand fallback.
 *
 * The store is 100% settings-driven (admin panel → D1 store_settings →
 * /api/public/settings). These constants are only used when a setting is
 * empty so the UI never renders a blank brand. They must contain NO real
 * business facts (phone numbers, addresses, socials, coupons): those come
 * from settings or stay empty. Owner-supplied facts are tracked in
 * docs/agent/OWNER_INPUTS.md.
 *
 * G2 note: DEFAULT_SITE_URL will move to a settings field (site_url) when
 * the dynamic configuration system lands; keep this module as the last
 * link of the fallback chain.
 */

export const DEFAULT_BRAND_NAME = "JxShoes";

export const DEFAULT_TAGLINE = "Online shoe store — nationwide delivery in Bangladesh";

/**
 * Canonical site URL used for metadataBase, sitemap, robots and JSON-LD.
 * Staging default: the workers.dev URL (updated per environment in wrangler
 * vars via NEXT_PUBLIC_SITE_URL). Custom domain is an owner decision tracked
 * in docs/agent/OWNER_INPUTS.md.
 */
export const DEFAULT_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "https://jxshoes-staging.standby-app.workers.dev";

/** Absolute URL helper — joins a path onto the site URL without double slashes. */
export function siteUrl(path = ""): string {
  const base = DEFAULT_SITE_URL;
  return path ? `${base}/${path.replace(/^\/+/, "")}` : base;
}

/** Bundled wordmark fallbacks (settings logo_url overrides these). */
export const LOGO_FALLBACK = "/brand/logo-wide.png";
export const LOGO_FALLBACK_DARK = "/brand/logo-wide-dark.png";
export const OG_IMAGE_FALLBACK = "/brand/og-cover.jpg";

/** Contact fallbacks — intentionally empty until the owner fills settings. */
export const DEFAULT_CONTACT_EMAIL = "";
export const DEFAULT_HOTLINE = "";
export const DEFAULT_SOCIAL_USERNAMES = {
  facebook_username: "",
  instagram_username: "",
  tiktok_username: "",
} as const;

/**
 * Brand, media & customer-care settings — the 17 fields introduced by
 * Supabase migration 0009. They live in the Cloudflare D1 ops binding (store_settings),
 * NOT in Supabase Postgres: the live database schema is frozen, and these are
 * display-only values (no money math), so D1 is the authoritative store.
 *
 * Isomorphic module: shared by the admin form (client), the admin API route
 * and the server-side public settings reader.
 */

export const BRAND_SETTINGS_FIELDS = [
  "brand_name",
  "tagline",
  "hotline_phone",
  "contact_email",
  "shop_address",
  "business_hours",
  "whatsapp_number",
  "facebook_username",
  "instagram_username",
  "tiktok_username",
  "logo_url",
  "favicon_url",
  "default_og_url",
  "hero_media_url",
  "hero_media_type",
  "invoice_signature_url",
  "gsc_verification",
] as const;

export type BrandField = (typeof BRAND_SETTINGS_FIELDS)[number];
export type BrandSettings = Record<BrandField, string>;

export const EMPTY_BRAND_SETTINGS: BrandSettings = BRAND_SETTINGS_FIELDS.reduce(
  (acc, f) => ({ ...acc, [f]: "" }),
  {} as BrandSettings,
);

export const HERO_MEDIA_TYPES = ["", "image", "video"] as const;

/** Length caps — generous but bounded, so a stray paste can't bloat rows. */
const MAX_LENGTH: Record<BrandField, number> = {
  brand_name: 120,
  tagline: 200,
  hotline_phone: 40,
  contact_email: 160,
  shop_address: 1000,
  business_hours: 400,
  whatsapp_number: 40,
  facebook_username: 80,
  instagram_username: 80,
  tiktok_username: 80,
  logo_url: 600,
  favicon_url: 600,
  default_og_url: 600,
  hero_media_url: 600,
  hero_media_type: 10,
  invoice_signature_url: 600,
  gsc_verification: 500,
};

const SOCIAL_FIELDS: BrandField[] = ["facebook_username", "instagram_username", "tiktok_username"];
const URL_FIELDS: BrandField[] = [
  "logo_url",
  "favicon_url",
  "default_og_url",
  "hero_media_url",
  "invoice_signature_url",
];

/**
 * Whitelist + normalize an untrusted payload (admin form or API body).
 * Unknown keys are dropped; every accepted value becomes a trimmed, capped
 * string. Social handles lose leading @; WhatsApp keeps digits and a leading
 * +; URL fields lose whitespace; hero_media_type must be an allowed enum.
 */
export function sanitizeBrandSettings(input: unknown): Partial<BrandSettings> {
  const out: Partial<BrandSettings> = {};
  if (!input || typeof input !== "object") return out;
  const obj = input as Record<string, unknown>;

  for (const field of BRAND_SETTINGS_FIELDS) {
    const raw = obj[field];
    if (raw === undefined || raw === null) continue;
    let value = String(raw).trim();

    if (field === "hero_media_type") {
      value = (HERO_MEDIA_TYPES as readonly string[]).includes(value) ? value : "";
    } else if (SOCIAL_FIELDS.includes(field)) {
      value = value.replace(/^@+/, "");
    } else if (field === "whatsapp_number") {
      value = value.replace(/[^\d+]/g, "");
    } else if (URL_FIELDS.includes(field)) {
      value = value.replace(/\s+/g, "");
    }

    out[field] = value.slice(0, MAX_LENGTH[field]);
  }

  // An empty hero URL always resets the media type so the storefront falls
  // back to the bundled image instead of rendering an empty <video>.
  if (out.hero_media_url !== undefined && !out.hero_media_url) {
    out.hero_media_type = "";
  }

  return out;
}

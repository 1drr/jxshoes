// Server-only access to the Cloudflare D1 binding ("DB" → the ops D1 database).
//
// Works in three places:
//   • Cloudflare Workers production — the real binding via OpenNext
//   • next dev — local miniflare binding (initOpenNextCloudflareForDev)
//   • any other runtime (build/prerender) — returns null
//
// Every consumer must degrade gracefully when getD1() is null: D1 carries
// display/ops data only, so the storefront falls back to bundled defaults.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { BRAND_SETTINGS_FIELDS, type BrandSettings } from "@/lib/brand-settings";

export function getD1(): D1Database | null {
  try {
    const { env } = getCloudflareContext() as unknown as { env?: { DB?: D1Database } };
    return env?.DB ?? null;
  } catch {
    return null;
  }
}

const BRAND_TTL_MS = 30_000;
let brandCache: { at: number; row: BrandSettings | null } | null = null;

/**
 * Cached read of the brand/settings singleton row.
 * Returns null when D1 is unavailable or the row has no values yet — callers
 * then fall back to Supabase RPC data / bundled defaults.
 */
export async function getBrandSettings(): Promise<BrandSettings | null> {
  if (brandCache && Date.now() - brandCache.at < BRAND_TTL_MS) return brandCache.row;
  let row: BrandSettings | null = null;
  try {
    const db = getD1();
    if (db) {
      const cols = BRAND_SETTINGS_FIELDS.join(", ");
      const res = await db
        .prepare(`SELECT ${cols} FROM store_settings WHERE id = 1`)
        .first<BrandSettings>();
      row = res ?? null;
    }
  } catch (e) {
    console.error("[d1] brand settings read failed:", e);
  }
  brandCache = { at: Date.now(), row };
  return row;
}

/** Clears the in-memory cache (called after an admin write on the same isolate). */
export function invalidateBrandSettingsCache() {
  brandCache = null;
}

/**
 * D1 settings repository — money/logistics (this table) merged with the
 * brand row (store_settings, migration 0001) to honor the engine's
 * public_store_settings contract (ENGINE_SPEC §2.6/§10):
 *   public  = delivery x2, meta_pixel_id + 16 brand fields
 *   admin   = + invoice_signature_url, bkash_number (bkash is exposed ONLY
 *             through deliveryPaymentInfo after order#+phone match)
 */
import type { D1Database } from "@cloudflare/workers-types";
import { iso } from "../../d1/client";
import type { PublicStoreSettings, SettingsRepository, SettingsRow } from "../types";

const BRAND_COLS = `brand_name, tagline, hotline_phone, contact_email, shop_address, business_hours, whatsapp_number, facebook_username, instagram_username, tiktok_username, logo_url, favicon_url, default_og_url, hero_media_url, hero_media_type, gsc_verification`;

export function d1SettingsRepository(db: D1Database): SettingsRepository {
  return {
    async publicStoreSettings(): Promise<PublicStoreSettings | null> {
      try {
        const [money, brand] = await Promise.all([
          db
            .prepare(`SELECT delivery_inside_dhaka, delivery_outside_dhaka, meta_pixel_id FROM settings WHERE id = 1`)
            .first<{ delivery_inside_dhaka: number; delivery_outside_dhaka: number; meta_pixel_id: string }>(),
          db
            .prepare(`SELECT ${BRAND_COLS} FROM store_settings WHERE id = 1`)
            .first<Record<string, string>>(),
        ]);
        if (!money && !brand) return null;
        return {
          delivery_inside_dhaka: money?.delivery_inside_dhaka ?? 60,
          delivery_outside_dhaka: money?.delivery_outside_dhaka ?? 120,
          meta_pixel_id: money?.meta_pixel_id ?? "",
          brand_name: brand?.brand_name ?? "",
          tagline: brand?.tagline ?? "",
          hotline_phone: brand?.hotline_phone ?? "",
          contact_email: brand?.contact_email ?? "",
          shop_address: brand?.shop_address ?? "",
          business_hours: brand?.business_hours ?? "",
          whatsapp_number: brand?.whatsapp_number ?? "",
          facebook_username: brand?.facebook_username ?? "",
          instagram_username: brand?.instagram_username ?? "",
          tiktok_username: brand?.tiktok_username ?? "",
          logo_url: brand?.logo_url ?? "",
          favicon_url: brand?.favicon_url ?? "",
          default_og_url: brand?.default_og_url ?? "",
          hero_media_url: brand?.hero_media_url ?? "",
          hero_media_type: (brand?.hero_media_type ?? "") as "" | "image" | "video",
          gsc_verification: brand?.gsc_verification ?? "",
        } as PublicStoreSettings;
      } catch {
        return null;
      }
    },

    async adminSettings(): Promise<SettingsRow | null> {
      try {
        const [money, brand] = await Promise.all([
          db
            .prepare(`SELECT * FROM settings WHERE id = 1`)
            .first<{
              id: number;
              delivery_inside_dhaka: number;
              delivery_outside_dhaka: number;
              bkash_number: string;
              meta_pixel_id: string;
              updated_at: number;
            }>(),
          db
            .prepare(
              `SELECT ${BRAND_COLS}, invoice_signature_url FROM store_settings WHERE id = 1`,
            )
            .first<Record<string, string>>(),
        ]);
        if (!money) return null;
        return {
          id: money.id,
          delivery_inside_dhaka: money.delivery_inside_dhaka,
          delivery_outside_dhaka: money.delivery_outside_dhaka,
          bkash_number: money.bkash_number,
          meta_pixel_id: money.meta_pixel_id,
          // Brand columns ride the same row for the admin panel (0009 fields).
          brand_name: brand?.brand_name ?? "",
          tagline: brand?.tagline ?? "",
          hotline_phone: brand?.hotline_phone ?? "",
          contact_email: brand?.contact_email ?? "",
          shop_address: brand?.shop_address ?? "",
          business_hours: brand?.business_hours ?? "",
          whatsapp_number: brand?.whatsapp_number ?? "",
          facebook_username: brand?.facebook_username ?? "",
          instagram_username: brand?.instagram_username ?? "",
          tiktok_username: brand?.tiktok_username ?? "",
          logo_url: brand?.logo_url ?? "",
          favicon_url: brand?.favicon_url ?? "",
          default_og_url: brand?.default_og_url ?? "",
          hero_media_url: brand?.hero_media_url ?? "",
          hero_media_type: (brand?.hero_media_type ?? "") as "" | "image" | "video",
          invoice_signature_url: brand?.invoice_signature_url ?? "",
          gsc_verification: brand?.gsc_verification ?? "",
          updated_at: iso(money.updated_at),
        } as SettingsRow;
      } catch {
        return null;
      }
    },

    async updateSettings(patch: Partial<SettingsRow>) {
      const sets: string[] = [];
      const vals: unknown[] = [];
      const allow: Partial<Record<keyof SettingsRow, string>> = {
        delivery_inside_dhaka: "delivery_inside_dhaka",
        delivery_outside_dhaka: "delivery_outside_dhaka",
        bkash_number: "bkash_number",
        meta_pixel_id: "meta_pixel_id",
      };
      for (const [key, col] of Object.entries(allow)) {
        const v = (patch as Record<string, unknown>)[key];
        if (v !== undefined) {
          sets.push(`${col} = ?`);
          vals.push(typeof v === "number" ? v : String(v ?? ""));
        }
      }
      // Brand columns route to store_settings (0001) — same transaction.
      const brandMap: Partial<Record<keyof SettingsRow, string>> = {
        brand_name: "brand_name",
        tagline: "tagline",
        hotline_phone: "hotline_phone",
        contact_email: "contact_email",
        shop_address: "shop_address",
        business_hours: "business_hours",
        whatsapp_number: "whatsapp_number",
        facebook_username: "facebook_username",
        instagram_username: "instagram_username",
        tiktok_username: "tiktok_username",
        logo_url: "logo_url",
        favicon_url: "favicon_url",
        default_og_url: "default_og_url",
        hero_media_url: "hero_media_url",
        hero_media_type: "hero_media_type",
        invoice_signature_url: "invoice_signature_url",
        gsc_verification: "gsc_verification",
      };
      const brandSets: string[] = [];
      const brandVals: unknown[] = [];
      for (const [key, col] of Object.entries(brandMap)) {
        const v = (patch as Record<string, unknown>)[key];
        if (v !== undefined) {
          brandSets.push(`${col} = ?`);
          brandVals.push(typeof v === "string" ? v.slice(0, 2000) : String(v ?? ""));
        }
      }
      const stmts: ReturnType<D1Database["prepare"]>[] = [];
      if (sets.length) {
        stmts.push(
          db
            .prepare(`UPDATE settings SET ${sets.join(", ")}, updated_at = unixepoch() WHERE id = 1`)
            .bind(...vals),
        );
      }
      if (brandSets.length) {
        stmts.push(
          db
            .prepare(`UPDATE store_settings SET ${brandSets.join(", ")}, updated_at = unixepoch() WHERE id = 1`)
            .bind(...brandVals),
        );
      }
      if (stmts.length) await db.batch(stmts);
    },
  };
}

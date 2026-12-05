// Server-only public settings fetch for RSC (layout generateMetadata, hero, etc.).
//
// Merge order (later wins):
//   1. Supabase public RPC — legacy fields (delivery charges, meta pixel id)
//   2. Cloudflare D1 brand row — the 0009 fields (brand, media, customer care,
//      socials, SEO) which live in D1 because the live Postgres schema is frozen
//
// Uses the anonymous key + the D1 binding — never a service role key.
// Returns null on total failure so pages fall back to static defaults.
import { cache } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getBrandSettings } from "@/lib/d1";
import type { PublicStoreSettings } from "@/lib/store";

export const getPublicSettings = cache(
  async (): Promise<Partial<PublicStoreSettings> | null> => {
    try {
      const [rpcRes, brand] = await Promise.all([
        supabase.rpc("public_store_settings"),
        getBrandSettings(),
      ]);
      const rpc = rpcRes.error ? null : (rpcRes.data?.[0] ?? null);
      if (!rpc && !brand) return null;
      return { ...(rpc ?? {}), ...(brand ?? {}) };
    } catch {
      return null;
    }
  },
);

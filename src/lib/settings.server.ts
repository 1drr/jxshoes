// Server-only public settings fetch for RSC (layout generateMetadata, hero, etc.).
//
// Merge order (later wins):
//   1. Repository settings — legacy fields (delivery charges, meta pixel id)
//   2. Cloudflare D1 brand row — the 0009 fields (brand, media, customer care,
//      socials, SEO) which live in D1 because the live Postgres schema is frozen
//
// Returns null on total failure so pages fall back to static defaults.
import { cache } from "react";
import { getRepositories } from "@/server/repositories";
import { getBrandSettings } from "@/lib/d1";
import type { PublicStoreSettings } from "@/lib/store";

export const getPublicSettings = cache(
  async (): Promise<Partial<PublicStoreSettings> | null> => {
    try {
      const [rpc, brand] = await Promise.all([
        (await getRepositories()).settings.publicStoreSettings(),
        getBrandSettings(),
      ]);
      if (!rpc && !brand) return null;
      return { ...(rpc ?? {}), ...(brand ?? {}) };
    } catch {
      return null;
    }
  },
);

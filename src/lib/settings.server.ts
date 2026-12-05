// Server-only public settings for RSC (layout generateMetadata, hero, etc.).
// G2-7: live service — KV read-through cache with version purge on write
// (GLOBAL RULE 4). Falls back to the repository path when no KV/D1.
import { cache } from "react";
import { getPublicSettingsLive } from "@/server/settings/service";
import { getRepositories } from "@/server/repositories";
import { getBrandSettings } from "@/lib/d1";
import type { PublicStoreSettings } from "@/lib/store";

export const getPublicSettings = cache(
  async (): Promise<Partial<PublicStoreSettings> | null> => {
    try {
      // D1 path: the live service already merges money + brand tables.
      const live = await getPublicSettingsLive();
      if (live) return live as Partial<PublicStoreSettings>;
      // Legacy path (no D1): repository RPC ∪ D1 brand row.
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

/**
 * Settings service (G2-7, GLOBAL RULE 4): server-rendered per request with
 * a KV cache + version purge on write.
 *
 * Reads:  KV `settings:version` → `settings:public:v<version>` (TTL 300s)
 *         → miss → D1 (source of truth) → KV put.
 * Writes: every admin settings mutation calls bumpSettingsVersion(), which
 *         DELETES the version key; the next read goes straight to D1 and
 *         re-installs the cache. Writes also invalidate the 30s isolate
 *         brand cache (same-isolate path).
 *
 * Instant-live: D1 reads are strongly consistent (single writer); KV is
 * eventually consistent across PoPs (typically seconds, documented in
 * ADR-004 §9) — the before/after proof lives in
 * scripts/verify-order-lifecycle.ts §14 and in the G2 test suite.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getServerD1 } from "../d1/client";
import { d1SettingsRepository } from "../repositories/d1/settings";
import { invalidateBrandSettingsCache } from "@/lib/d1";

interface KVLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

const VERSION_KEY = "settings:version";
const valueKey = (v: string) => `settings:public:v${v}`;
const VALUE_TTL_SEC = 300;

function kv(): KVLike | null {
  try {
    const { env } = getCloudflareContext() as unknown as { env?: { CONFIG_CACHE?: KVLike } };
    return env?.CONFIG_CACHE ?? null;
  } catch {
    return null;
  }
}

interface PublicSettingsShape {
  delivery_inside_dhaka: number;
  delivery_outside_dhaka: number;
  meta_pixel_id: string;
  [key: string]: unknown;
}

async function readFromD1(): Promise<PublicSettingsShape | null> {
  const db = getServerD1();
  if (!db) return null;
  return (await d1SettingsRepository(db).publicStoreSettings()) as PublicSettingsShape | null;
}

/** Purge: called by every settings write. Next read hits D1. */
export async function bumpSettingsVersion(): Promise<void> {
  invalidateBrandSettingsCache();
  const store = kv();
  if (!store) return;
  try {
    await store.delete(VERSION_KEY);
  } catch (e) {
    console.error("[settings] version purge failed:", e);
  }
}

/**
 * Public storefront settings with the KV read-through cache.
 * Returns null when nothing is configured (callers use defaults).
 */
export async function getPublicSettingsLive(): Promise<PublicSettingsShape | null> {
  const store = kv();
  if (store) {
    try {
      const version = await store.get(VERSION_KEY);
      if (version) {
        const key = valueKey(version);
        const cached = await store.get(key);
        if (cached) return JSON.parse(cached) as PublicSettingsShape;
        const fresh = await readFromD1();
        if (fresh) await store.put(key, JSON.stringify(fresh), { expirationTtl: VALUE_TTL_SEC });
        return fresh;
      }
      const fresh = await readFromD1();
      if (fresh) {
        // Install a fresh version + value so hot reads stay cached.
        const newVersion = String(Date.now());
        await store.put(valueKey(newVersion), JSON.stringify(fresh), { expirationTtl: VALUE_TTL_SEC });
        await store.put(VERSION_KEY, newVersion, { expirationTtl: VALUE_TTL_SEC * 2 });
      }
      return fresh;
    } catch (e) {
      console.error("[settings] KV read failed, falling back to D1:", e);
    }
  }
  return readFromD1();
}

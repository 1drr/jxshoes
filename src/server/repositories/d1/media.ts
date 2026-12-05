/**
 * D1/R2 media repository — object storage on Workers (engine §16 mapping).
 *
 * Objects live in the private R2 bucket (binding BUCKET). Public reads go
 * through /media/<key> which serves content-hash-named objects with
 * immutable caching; the bucket itself is never listable publicly.
 * Signed URLs become deterministic /media URLs (content-addressed names
 * make long-lived links safe without query-string signing).
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { R2Bucket } from "@cloudflare/workers-types";
import type { MediaRepository, StorageListEntry } from "../types";

export function getR2(): R2Bucket | null {
  try {
    const { env } = getCloudflareContext() as unknown as { env?: { BUCKET?: R2Bucket } };
    return env?.BUCKET ?? null;
  } catch {
    return null;
  }
}

export function mediaPublicUrl(key: string): string {
  const clean = key.replace(/^\/+/, "");
  return `/media/${clean}`;
}

export function d1MediaRepository(): MediaRepository {
  const requireBucket = (): R2Bucket => {
    const bucket = getR2();
    if (!bucket) throw new Error("Media storage is not configured (R2 binding missing).");
    return bucket;
  };
  return {
    async listStorage(limit): Promise<StorageListEntry[]> {
      const bucket = requireBucket();
      const listed = await bucket.list({ limit: Math.min(Math.max(limit, 1), 1000) });
      return (listed?.objects ?? []).map((o) => ({ name: o.key, size: o.size }));
    },

    async createSignedUrls(paths, _expiresInSeconds) {
      // Content-addressed public URLs — immutable, no signing needed.
      const map = new Map<string, string>();
      for (const p of paths) map.set(p, mediaPublicUrl(p));
      return map;
    },

    async createSignedUrl(path, _expiresInSeconds) {
      return mediaPublicUrl(path);
    },

    async removeStorage(paths) {
      const bucket = requireBucket();
      if (paths.length) await bucket.delete(paths);
    },
  };
}

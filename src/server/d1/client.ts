/**
 * Server-side D1 access for the G2 repositories.
 *
 * Works in the deployed Worker (OpenNext `getCloudflareContext`) and in
 * `next dev` (local miniflare binding via initOpenNextCloudflareForDev).
 * Returns null when no binding exists (build/prerender/unknown runtime) —
 * every consumer must degrade gracefully.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database } from "@cloudflare/workers-types";

export function getServerD1(): D1Database | null {
  try {
    const { env } = getCloudflareContext() as unknown as { env?: { DB?: D1Database } };
    return env?.DB ?? null;
  } catch {
    return null;
  }
}

/** True when the request runs server-side inside a JS runtime (not build). */
export function isServerRuntime(): boolean {
  return typeof window === "undefined";
}

/** WebCrypto is available in Workers and Node 20+ (globalThis.crypto). */
export function subtle(): SubtleCrypto {
  const c = globalThis.crypto;
  if (!c?.subtle) throw new Error("WebCrypto unavailable in this runtime");
  return c.subtle;
}

/** unixepoch seconds → ISO string (domain contract uses ISO timestamps). */
export const iso = (epoch: number | null | undefined): string =>
  epoch == null ? new Date().toISOString() : new Date(epoch * 1000).toISOString();

export const now = (): number => Math.floor(Date.now() / 1000);

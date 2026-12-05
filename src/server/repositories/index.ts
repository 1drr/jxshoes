/**
 * Repository factory — the single entry point for data access (G2-9: the
 * Cloudflare-only engine; the legacy provider baseline is removed).
 *
 * Selection:
 *   browser       → http/*  (same interfaces over the API routes)
 *   server + D1   → d1/*    (Workers, wrangler dev, local builds)
 *   otherwise     → unconfigured/* (build/prerender: honest empty states)
 *
 * IMPORTANT: the d1 implementation is loaded through a dynamic import —
 * its module carries server-only dependencies (bindings) that must never
 * enter a client bundle. getRepositories() is therefore async; facades
 * await it.
 */
import type { Repositories } from "./types";
import { unconfiguredRepositories } from "./unconfigured";
import { httpRepositories } from "./http";
import { getServerD1 } from "../d1/client";

let cached: Repositories | undefined;

const isBrowser = typeof window !== "undefined";

/** True when a data backend is wired (used by UI to explain empty states). */
export function isBackendConfigured(): boolean {
  if (isBrowser) return true; // http routes answer honestly (401/503)
  return getServerD1() != null;
}

export async function getRepositories(): Promise<Repositories> {
  if (cached) return cached;
  if (isBrowser) {
    cached = httpRepositories();
    return cached;
  }
  if (getServerD1() != null) {
    const { d1Repositories } = await import("./d1");
    cached = d1Repositories();
    return cached;
  }
  cached = unconfiguredRepositories();
  return cached;
}

/** Test hook: reset the cached provider selection. */
export function resetRepositories(): void {
  cached = undefined;
}

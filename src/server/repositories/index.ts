/**
 * Repository factory — the single entry point for data access.
 *
 * Selection (G2):
 *   browser            → http/*  (same interfaces over the API routes)
 *   server + D1        → d1/*    (the Cloudflare-only engine)
 *   server, no D1      → supabase/* if env vars exist (engine baseline
 *                         kept until G2-9 removes it) else unconfigured/*
 *
 * IMPORTANT: the d1/supabase implementations are loaded through dynamic
 * imports — their modules carry server-only dependencies (next/headers,
 * bindings) that must never enter a client bundle. getRepositories() is
 * therefore async; facades await it.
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
  if (getServerD1() != null) return true;
  return supabaseEnvConfigured();
}

function supabaseEnvConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
      process.env.SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY,
  );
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
  if (supabaseEnvConfigured()) {
    const { supabaseRepositories } = await import("./supabase");
    cached = supabaseRepositories();
    return cached;
  }
  cached = unconfiguredRepositories();
  return cached;
}

/** Test hook: reset the cached provider selection. */
export function resetRepositories(): void {
  cached = undefined;
}

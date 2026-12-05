/**
 * Repository factory — the single entry point for data access.
 *
 * Selection (G2):
 *   browser            → http/*  (same interfaces over the API routes)
 *   server + D1        → d1/*    (the Cloudflare-only engine)
 *   server, no D1      → supabase/* if env vars exist (engine baseline
 *                         kept until G2-9 removes it) else unconfigured/*
 *
 * UI code never branches on the provider itself.
 */
import { getServerD1 } from "../d1/client";
import type { Repositories } from "./types";
import { unconfiguredRepositories } from "./unconfigured";
import { supabaseRepositories } from "./supabase";
import { isSupabaseConfigured } from "@/integrations/supabase/client";
import { d1Repositories } from "./d1";
import { httpRepositories } from "./http";

let cached: Repositories | undefined;

const isBrowser = typeof window !== "undefined";

/** True when a data backend is wired (used by UI to explain empty states). */
export function isBackendConfigured(): boolean {
  if (isBrowser) return true; // http routes answer honestly (401/503)
  if (getServerD1() != null) return true;
  return isSupabaseConfigured(); // interim baseline, removed in G2-9
}

export function getRepositories(): Repositories {
  if (cached) return cached;
  if (isBrowser) {
    cached = httpRepositories();
  } else if (getServerD1() != null) {
    cached = d1Repositories();
  } else {
    cached = isSupabaseConfigured() ? supabaseRepositories() : unconfiguredRepositories();
  }
  return cached;
}

/** Test hook: reset the cached provider selection. */
export function resetRepositories(): void {
  cached = undefined;
}

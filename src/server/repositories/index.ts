/**
 * Repository factory — the single entry point for data access.
 *
 * Picks the implementation by configuration. Today: Supabase (engine
 * baseline, behind the interface so G2 can swap it) or the unconfigured
 * null-object set. G2 adds a "d1" implementation selected when the D1
 * binding is present; UI code never branches on the provider itself.
 */
import { isSupabaseConfigured } from "@/integrations/supabase/client";
import type { Repositories } from "./types";
import { unconfiguredRepositories } from "./unconfigured";
import { supabaseRepositories } from "./supabase";

let cached: Repositories | undefined;

/** True when a data backend is wired (used by UI to explain empty states). */
export function isBackendConfigured(): boolean {
  return isSupabaseConfigured();
}

export function getRepositories(): Repositories {
  if (cached) return cached;
  cached = isSupabaseConfigured() ? supabaseRepositories() : unconfiguredRepositories();
  return cached;
}

/** Test hook: reset the cached provider selection. */
export function resetRepositories(): void {
  cached = undefined;
}

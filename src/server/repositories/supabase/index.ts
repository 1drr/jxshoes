/**
 * Supabase repository set — the engine-baseline provider.
 * Selected by the factory (../index.ts) when Supabase env vars are present.
 */
import type { Repositories } from "../types";
import { supabaseCatalogRepository } from "./catalog";
import { supabaseOrdersRepository } from "./orders";
import {
  supabaseCouponsRepository,
  supabaseReviewsRepository,
  supabaseSettingsRepository,
} from "./misc";
import { supabaseAuthRepository, supabaseMediaRepository, supabaseUsersRepository } from "./auth";

export function supabaseRepositories(): Repositories {
  return {
    catalog: supabaseCatalogRepository(),
    orders: supabaseOrdersRepository(),
    settings: supabaseSettingsRepository(),
    reviews: supabaseReviewsRepository(),
    coupons: supabaseCouponsRepository(),
    users: supabaseUsersRepository(),
    auth: supabaseAuthRepository(),
    media: supabaseMediaRepository(),
  };
}

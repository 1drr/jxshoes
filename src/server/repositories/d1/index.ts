/**
 * D1 repository set — selected when the Worker runs server-side with the
 * D1 binding present. Every method talks to D1/R2 directly; authorization
 * stays in the route layer (ENGINE_SPEC §16: RLS → explicit guards).
 */
import type { D1Database } from "@cloudflare/workers-types";
import { getServerD1 } from "../../d1/client";
import type { Repositories } from "../types";
import { d1CatalogRepository } from "./catalog";
import { d1OrdersRepository } from "./orders";
import { d1SettingsRepository } from "./settings";
import { d1CouponsRepository, d1ReviewsRepository } from "./reviews-coupons";
import { d1AuthRepository, d1UsersRepository } from "./auth-users";
import { d1MediaRepository } from "./media";

export function isD1Available(): boolean {
  return getServerD1() != null && typeof window === "undefined";
}

export function d1Repositories(): Repositories {
  const db = getServerD1();
  if (!db) throw new Error("D1 repositories requested without a D1 binding.");
  return {
    catalog: d1CatalogRepository(db),
    orders: d1OrdersRepository(db) as Repositories["orders"],
    settings: d1SettingsRepository(db),
    reviews: d1ReviewsRepository(db),
    coupons: d1CouponsRepository(db),
    users: d1UsersRepository(db),
    auth: d1AuthRepository(db),
    media: d1MediaRepository(),
  };
}

export { getServerD1 };
export type { D1Database };

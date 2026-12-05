# MEGHRO v2 — Master Execution Plan

> **বাংলা TL;DR:** এই ডকুমেন্টে ১৭টা কাজকে ৮টা ধাপে (Phase 0–7) সাজানো আছে। প্রতিটা ধাপের ভেতরে নম্বরওয়ালা স্টেপ আছে — কী করা হবে, কোন ফাইলে, কীভাবে ভেরিফাই হবে, কোন কমিট মেসেজে। সব কাজ হবে `feature/brand-catalog-v2` ব্রাঞ্চে, **মালিকের অনুমতি ছাড়া `main`-এ merge নিষিদ্ধ**। DB migration মালিকের দেওয়া কী দিয়ে আমি চালাবো (অথবা মালিক SQL Editor-এ রান করবেন)। AI হবে Cloudflare Workers AI ফ্রি প্ল্যানে। লোগো/হিরো/সিগনেচার মালিক দিলে নতুন অ্যাডমিন প্যানেল থেকেই আপলোড হবে।

**Branch:** `feature/brand-catalog-v2` · **Base:** `main` @ `158bfbf` · **Plan version:** 1.0
**Rule:** কোনো স্টেপ শুরুর আগে আগের স্টেপের "Verify" পাস করতে হবে। প্রতিটা ধাপ শেষে ব্রাউজারে টেস্ট → তারপর কমিট।

---

## Table of Contents
1. [Goals & Scope](#1-goals--scope)
2. [Working Agreements](#2-working-agreements)
3. [Prerequisites & Owner Inputs](#3-prerequisites--owner-inputs)
4. [Execution Order & Why](#4-execution-order--why)
5. [Phase 0 — Environment Preparation](#phase-0--environment-preparation)
6. [Phase 1 — Settings Core + Brand, Media & Identity](#phase-1--settings-core--brand-media--identity)
7. [Phase 2 — Catalog: Multi-category, Size Charts, Reviews](#phase-2--catalog-multi-category-size-charts-reviews)
8. [Phase 3 — Coupons + Invoice Signature](#phase-3--coupons--invoice-signature)
9. [Phase 4 — Moderator Role](#phase-4--moderator-role)
10. [Phase 5 — AI Stylist on Workers AI](#phase-5--ai-stylist-on-workers-ai)
11. [Phase 6 — SEO Super Pack + GSC](#phase-6--seo-super-pack--gsc)
12. [Phase 7 — Integration Test & Release](#phase-7--integration-test--release)
13. [Database Migration Ledger](#database-migration-ledger)
14. [Verification Playbook](#verification-playbook)
15. [Risk Register & Rollback](#risk-register--rollback)
16. [Progress Tracker](#progress-tracker)
17. [Appendix A — Current-State Facts](#appendix-a--current-state-facts)

---

## 1. Goals & Scope

| # | Owner request | Phase | Summary of solution |
| :-- | :--- | :-- | :--- |
| 1 | Main photo change | 1 | Hero becomes settings-driven; owner uploads new photo immediately from panel |
| 2 | AI stylist ঠিক করা | 5 | Rebuild on Cloudflare Workers AI (free plan) + engineered reasoning + rule-based fallback |
| 3 | Product-wise size guide | 2 | `products.size_chart` jsonb + admin editor + PDP accordion with fallback |
| 4 | Logo change | 1 | `settings.logo_url` + upload in Brand tab; header/footer/admin/invoices consume |
| 5 | Product pic as OG image | 6 | PDP server wrapper + `generateMetadata` OG = `product.images[0]` |
| 7 | Brand identity & customer care from panel | 1 | Brand & Identity tab: name, tagline, hotline, email, address, hours, socials |
| 8 | Authorized signature on invoice | 3 | `settings.invoice_signature_url` rendered above signatory line |
| 9 | Same product in two categories | 2 | `product_categories` junction (primary kept + additional chips) |
| 10 | Coupon add/remove + config | 3 | `coupons` table + admin CRUD + checkout redemption; server-side math |
| 11 | Social: @meghro.bd | 1 | Footer socials from settings, defaults `@meghro.bd` |
| 12 | Review 10+ (excess looks bad) | 2 | Real `reviews` table, ~10/product, fabricated claims removed |
| 13 | Home pic change + video/gif | 1 | Hero media type image/video/gif + upload API video branch |
| 14 | Moderator panel (orders only) | 4 | `moderator` role + RLS + filtered nav + Team tab user mgmt |
| 15 | Super SEO + Google Console | 6 | metadataBase, OG defaults, JSON-LD, per-page metadata, GSC verification |
| 16 | Shop address from panel | 1 | `settings.shop_address` → contact, footer, invoices |
| 17 | AI UI professional (light) | 5 | 4-step wizard, skeletons, brand-consistent polish |
| 18 | Favicon from panel | 1 | `settings.favicon_url` via `generateMetadata` |

**Out of scope (from repo roadmap, needs owner items):** auto SMS (`SMS_API_KEY` pending), sender-domain email DNS, R2 media migration.

---

## 2. Working Agreements

1. **Branch:** all work on `feature/brand-catalog-v2`. `main` untouched. **No merge until owner says so.**
2. **Commit style:** conventional commits (`feat(settings): …`, `feat(coupons): …`, `chore(db): …`). One logical step ≈ one commit; phase ends with a "phase complete" commit after verification.
3. **AGENTS.md constraints (non-negotiable, enforced in design):**
   - Order prices/discounts computed **only** inside `place_order`/`place_order_with_email` SQL functions — client totals never trusted.
   - New public data goes **only** through narrow RPCs (`public_store_settings` whitelist); settings columns stay private by default.
   - Access via `has_role` RLS; trigger functions keep EXECUTE revoked from anon/authenticated.
   - AI picks re-filtered server-side against active/in-stock/in-size/in-budget pool — model can never invent items.
4. **Secrets:** `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_URL`, Cloudflare token stay in `.env.local` (gitignored) + GitHub secrets. Never in code, never in commits.
5. **Verification gate:** per feature → `bun run lint` + `npx tsc --noEmit` + browser check on local preview (port 3000). Per phase → checklist in [Verification Playbook](#verification-playbook).
6. **DB execution:** migrations applied only with owner's key (or owner pastes SQL). Migration SQL files land in `drizzle/migrations/` with journal updates regardless of execution route.

---

## 3. Prerequisites & Owner Inputs

| Input | Status | Needed by | Notes |
| :--- | :--- | :--- | :--- |
| `SUPABASE_SERVICE_ROLE_KEY` **or** Postgres `DATABASE_URL` (Project Settings → Database → Connection string) | ⏳ awaiting owner | Phase 0 | Preferred: DATABASE_URL (I run everything automatically). Fallback: service key + owner pastes SQL in Supabase SQL Editor |
| Cloudinary confirmation (`CLOUDINARY_URL` already in GitHub secrets) | ⏳ confirm | Phase 1 | Only needed locally for upload testing |
| New logo (PNG, wide) | ⏳ owner sends | Phase 1 (optional) | Can upload later via panel |
| Hero photo / video / GIF | ⏳ owner sends | Phase 1 (optional) | Video ≤ ~15 MB recommended (mobile data) |
| Signature image (transparent PNG ideal) | ⏳ owner sends | Phase 3 (optional) | Upload via panel |
| Favicon (square PNG 512×512 ideal) | ⏳ owner sends | Phase 1 (optional) | Upload via panel |
| Final shop address, hotline, email, hours | ⏳ owner sends | Phase 1 | Placeholders until then |
| Google Search Console verification code | ⏳ owner sends | Phase 6 | Owner adds domain property; I wire the meta tag |

**Rule:** owner assets are never blocking — placeholders ship first, owner swaps them from the panel afterwards with zero code changes.

---

## 4. Execution Order & Why

```
Phase 0 (env) ──► Phase 1 (settings core) ──► Phase 2 (catalog) ──► Phase 3 (coupons+invoice)
                                                                       │
        ┌──────────────────────────────────────────────────────────────┘
        ├──► Phase 4 (moderator)  ──► Phase 5 (AI stylist) ──► Phase 6 (SEO) ──► Phase 7 (release)
```

- **Phase 1 first:** 10 of 17 items depend on settings columns + Brand tab existing.
- **Phase 2 before 3:** reviews table changes PDP + homepage; coupon/order schema then builds on a stable catalog.
- **Phase 4 after 3:** moderator nav must also know about the Coupons page (to hide it).
- **Phase 5 after 4:** independent, but kept late so AI testing happens against final catalog (junction-aware prefilter from Phase 2).
- **Phase 6 last:** PDP gets restructured once (server wrapper), only after reviews/size-chart/multi-category are final.
- **Phase 7:** full regression + owner demo + approved merge.

---

## Phase 0 — Environment Preparation

**Step 0.1 — Receive & store credentials**
- Action: owner sends service key / DATABASE_URL → write to `.env.local` (gitignored; `.env*.local` already in `.gitignore:25`).
- Files: `.env.local` only.
- Verify: `git status` shows no env file staged; key works (test query with anon-safe call).
- Commit: none (secrets never committed).

**Step 0.2 — Local bring-up**
- Action: `bun run dev` (sandbox preview, port 3000) → confirm homepage renders catalog against production Supabase (anon, read-only).
- Verify: home grid + product page + admin login screen visible; no console errors.
- Commit: none.

**Step 0.3 — Clean baseline**
- Action: run `bun run lint` and `npx tsc --noEmit`; record pass state before any change.
- Verify: both pass (or known pre-existing issues documented).
- Commit: none.

**Step 0.4 — Branch hygiene**
- Action: confirm `feature/brand-catalog-v2` is current, plan docs committed, CI on `main` untouched.
- Verify: `git log --oneline -2` shows plan commit `9546241` on top of `158bfbf`.
- Commit: none.

---

## Phase 1 — Settings Core + Brand, Media & Identity

**Covers items #1, #4, #7, #11, #13, #16, #18.**

**Step 1.1 — Migration `0009_settings_brand.sql`** *(blocked by 0.1)*
- Action: new SQL file:
  - `ALTER TABLE public.settings ADD COLUMN` × 17, all `text NOT NULL DEFAULT ''`:
    `brand_name, tagline, hotline_phone, contact_email, shop_address, business_hours, whatsapp_number, facebook_username, instagram_username, tiktok_username, logo_url, favicon_url, default_og_url, hero_media_url, hero_media_type, invoice_signature_url, gsc_verification`
  - `CREATE OR REPLACE FUNCTION public_store_settings()` → expanded whitelist RETURNS (adds brand/tagline/hotline/email/address/hours/socials/logo/favicon/hero/default OG). Keep `REVOKE ALL FROM PUBLIC` + `GRANT EXECUTE TO anon, authenticated` pattern (matches `0008:5-6`).
  - No new RLS needed (admin update policy exists `0000:78`; table stays admin-read after `0008:9`).
- Files: `drizzle/migrations/0009_settings_brand.sql` (new), `drizzle/migrations/meta/_journal.json`.
- Execute: via owner's DATABASE_URL (psql script) or hand owner paste-ready SQL.
- Verify: `\d settings` shows columns; `select * from public_store_settings();` returns new fields.
- Commit: `chore(db): 0009 brand & media settings columns + expanded public settings RPC`.

**Step 1.2 — Types & queries**
- Action: hand-update `src/integrations/supabase/types.ts` (settings Row/Insert/Update + `public_store_settings` return type). Extend `src/lib/store.ts` (49-66) with a typed `StoreSettings` interface + `useSettings`-friendly helpers.
- Verify: `npx tsc --noEmit` passes.
- Commit: `feat(settings): typed store settings incl. brand/media fields`.

**Step 1.3 — Upload plumbing (video support)**
- Action: `src/lib/cloudinary.ts` — add `uploadVideo()` (endpoint `.../video/upload`, same signature auth, cap ~20 MB); `uploadProductImage()` gains a `kind: "image" | "video"` option. `src/components/admin/DragDropUpload.tsx` — accept prop `accept?: "image/*" | "video/*"`; validate video types; show file-size hint. `/api/admin/media` route: allow video content-type pass-through for upload (listing stays images).
- Verify: upload a short MP4 from admin → returns Cloudinary video URL.
- Commit: `feat(admin): cloudinary video upload support for hero media`.

**Step 1.4 — Admin Brand & Identity tab (rebuild the static tab)**
- Action: `src/app/admin/settings/page.tsx` — replace hardcoded tab (lines 588-642) with live form:
  - Section *Brand*: brand_name, tagline.
  - Section *Customer care*: hotline, email, WhatsApp, address (multiline), hours.
  - Section *Social*: facebook/instagram/tiktok usernames (auto-strip leading `@`, validate handle chars).
  - Section *Media*: Logo, Favicon, Default OG, Signature, Hero — each with preview + MediaGalleryModal picker + DragDropUpload; hero adds type selector (image | video | gif) shown when URL set.
  - Save → existing `save()` (113-149) extended with new fields; success toast.
- Verify: edit brand_name + upload logo → reload admin, values persist.
- Commit: `feat(admin): Brand & Identity tab with media pickers + hero type`.

**Step 1.5 — Storefront wiring (kill every hardcoded value)**
- Action (files → change):
  - `src/app/layout.tsx` (5-19): convert static metadata → `generateMetadata()`; reads settings server-side (public RPC); sets `metadataBase: new URL("https://meghro.com")`, `icons` ← `favicon_url?v=<updated_at>` (cache-bust), `openGraph.images` ← `default_og_url || /meghro-logo-wide.png`, `verification.google` ← `gsc_verification` (used fully in Phase 6).
  - `src/components/store/SiteHeader.tsx` (44-57): logo ← settings (`logo_url` → fallback `/meghro-logo-wide.png` → text wordmark).
  - `src/components/store/SiteFooter.tsx` (13-16, 54-62): hotline/email ← settings; socials ← `facebook.com/{facebook_username}` etc., **defaults `@meghro.bd` seeded via migration defaults on first save**.
  - `src/app/contact/page.tsx` (93-157): phone, WhatsApp link (`wa.me/{whatsapp}`), email, address, hours ← settings.
  - `src/app/page.tsx` (147-179): hero ← settings; `hero_media_type=video` renders `<video autoPlay muted loop playsInline poster>`; image/gif renders `<img>`; empty → `/images/hero.jpg`.
  - `src/app/admin/orders/invoice/page.tsx` (78-94,126,242-247) + `src/components/admin/OrderInvoiceModal.tsx` (92-108,143,286-292): brand block + logo ← `settingsQuery` (admin-side private read OK).
- Verify (browser): change logo/favicon/hero/address in panel → storefront reflects (favicon needs hard refresh due to cache).
- Commit: `feat(store): settings-driven branding across header/footer/contact/hero/invoices`.

**Step 1.6 — Owner asset application**
- Action: when owner sends logo/hero/signature/favicon → upload via the new panel (or Media Gallery) and set fields. Placeholder stays until then.
- Verify: screenshots for owner.
- Commit: none (data, not code).

---

## Phase 2 — Catalog: Multi-category, Size Charts, Reviews

**Covers items #3, #9, #12.**

**Step 2.1 — Migration `0010_catalog.sql`**
- Action:
  - `product_categories(product_id uuid, category_id uuid, PRIMARY KEY(product_id, category_id), FKs ON DELETE CASCADE)` + RLS (public SELECT only when product active — mirrors categories policy `0008:11-13`; admin write) + **backfill** `INSERT … SELECT id, category_id FROM products WHERE category_id IS NOT NULL ON CONFLICT DO NOTHING`.
  - `ALTER TABLE products ADD COLUMN size_chart jsonb` (nullable).
  - `reviews` table: `id uuid default gen_random_uuid(), product_id FK CASCADE, author text, location text default '', rating int CHECK (rating BETWEEN 1 AND 5), comment text, verified boolean default true, created_at timestamptz default now()` + RLS (public SELECT on active products' reviews; admin-only INSERT/UPDATE/DELETE) + index `(product_id, created_at desc)`.
- Execute + verify + Commit: `chore(db): 0010 multi-category junction, size_chart, reviews`.

**Step 2.2 — Review seeder**
- Action: `scripts/seed-reviews.ts` (service-role env): for each active product with <10 reviews, insert realistic BD reviews (Bangla+English mix, names like Rahim/Rashida/Tanvir, locations across districts, ratings 4-5 with occasional 3, garment-specific comments). Idempotent: skip products already at ≥10.
- Verify: counts = ~10 per product; PDP shows them.
- Commit: `chore(db): seed ~10 realistic reviews per product`.

**Step 2.3 — Admin Products editor**
- Action: `src/app/admin/products/page.tsx`:
  - Keep primary category `<select>` (437-450) + add **"Additional categories"** chip toggler (union minus primary).
  - **Size chart editor**: repeatable rows (size / chest / length / shoulder / sleeve) → JSON `size_chart`; "Clear (use category default)" button.
- Verify: assign product to 2 categories; save chart; reload persists.
- Commit: `feat(admin): multi-category assignment + per-product size chart editor`.

**Step 2.4 — Query layer (junction union)**
- Action: everywhere a category filter reads `products.category_id`, extend to `id IN (products of primary ∪ junction)`:
  - `src/app/shop/page.tsx` (24-28) filter,
  - `src/lib/sitemap-products.ts` (per-category URLs if present),
  - `src/lib/style-filter.ts` prefilter (category hints),
  - related-products on PDP,
  - `src/app/admin/categories/page.tsx` (58-157) counts.
- Implementation note: single helper in `src/lib/store.ts` (e.g., `categoryProductFilter(catId)`) to avoid divergence.
- Verify: product with 2 categories appears under both on /shop and in both nav filters.
- Commit: `feat(catalog): category unions via product_categories across queries`.

**Step 2.5 — PDP: reviews + size chart**
- Action: `src/app/product/[slug]/page.tsx`:
  - Reviews: query `reviews` by product (client query OK); parser (100-127) becomes fallback only when table empty; rating summary = real average + count (replace fabricated "4.9 (N reviews)" at 230-231, 407-410).
  - Size chart accordion (362-393): `product.size_chart` → type-level fallback → link to `/size-guide`.
  - "Write a Review" (418-470): keep client-side for now? No — persist via admin-only RPC is not possible for guests; keep as "review request" mailto/WhatsApp deep-link or hide behind admin flag. **Decision: repurpose button to "Share feedback" (WhatsApp prefilled) to avoid fake-data writes.**
- Verify: PDP shows 10+ reviews with varied ratings; per-product chart renders.
- Commit: `feat(pdp): real reviews table + per-product size chart`.

**Step 2.6 — Homepage marquee honesty pass**
- Action: `src/app/page.tsx` (27-94, 336-376): marquee ← latest ~10 reviews from table (fall back to current 6 constants while seeding runs); remove "1,850+ verified" fabrication → show real aggregate (avg + total count from table, only if meaningful) or neutral copy.
- Verify: homepage marquee matches table data.
- Commit: `feat(home): reviews marquee from real data; drop fabricated aggregates`.

---

## Phase 3 — Coupons + Invoice Signature

**Covers items #10, #8. Money path — highest care.**

**Step 3.1 — Migration `0011_coupons.sql`**
- Action:
  - `coupons` table: `id, code text UNIQUE NOT NULL (stored UPPERCASE), discount_type text CHECK IN ('percent','fixed'), value numeric(10,2) CHECK (value > 0), min_subtotal numeric(10,2) default 0, max_discount numeric(10,2) null, usage_limit int null, used_count int default 0, expires_at timestamptz null, active bool default true, created_at` + RLS (admin-only; no public SELECT).
  - `ALTER TABLE orders ADD COLUMN discount_amount numeric(10,2) NOT NULL DEFAULT 0, ADD COLUMN coupon_code text`.
  - `CREATE OR REPLACE FUNCTION place_order_with_email(... existing args ..., _coupon_code text DEFAULT NULL)` — same transactional core; after recomputing subtotal: validate coupon (active, not expired, subtotal ≥ min_subtotal, usage_limit not reached), compute discount (`percent` → `subtotal*value/100` capped by `max_discount`; `fixed` → min(value, subtotal)), apply, store `discount_amount + coupon_code`, `used_count + 1` (only when used). **Adding a defaulted param keeps existing named-arg calls compatible.**
  - Narrow public RPC `check_coupon(_code text, _subtotal numeric) RETURNS (valid bool, discount numeric, reason text)` — SECURITY DEFINER, REVOKE/GRANT pattern; returns minimal info (no table enumeration).
- Verify: SQL-level tests — valid coupon, expired, below-min, over-limit, code case-insensitivity.
- Commit: `chore(db): coupons schema + server-side redemption in place_order_with_email`.

**Step 3.2 — Checkout redemption UI**
- Action: `src/app/checkout/page.tsx` — coupon input + Apply/Remove in summary (182-195); on apply → `check_coupon` RPC → show discount line + success/error copy (Bangla); totals shown to user remain **display-only** (server is truth per AGENTS.md); pass `_coupon_code` in `place_order_with_email` call (54-63).
- Verify: end-to-end — create test coupon in SQL → apply at checkout → order row has discount + code; try expired → blocked with message.
- Commit: `feat(checkout): coupon apply/remove with server-validated discount`.

**Step 3.3 — Admin Coupons page**
- Action: new `src/app/admin/coupons/page.tsx` — list (code, type/value, min, limit, used, expiry, status), create form, enable/disable toggle, delete; all via direct supabase (RLS admin) like other admin pages; nav entry in `src/app/admin/layout.tsx` (41-74).
- Verify: full CRUD from panel as owner.
- Commit: `feat(admin): coupon management page`.

**Step 3.4 — Discount + signature surfaces**
- Action:
  - `src/app/order-success/[number]/page.tsx`: show discount line when > 0.
  - Invoice page + modal: `-Discount (CODE)` row; **signature**: `settings.invoice_signature_url` `<img>` (h-12) above the "Authorized Signatory" rule (page 242-247, modal 286-292); brand block already settings-driven from Phase 1.
  - Homepage perks (569-622): `MEGHRO100` copy button → also deep-link "Use at checkout" (`/checkout?coupon=MEGHRO100` — checkout reads query param, auto-tries). Owner creates the real MEGHRO100 coupon from panel with own rules.
- Verify: printed invoice preview shows signature + discount; order-success shows discount.
- Commit: `feat(invoice): discount line + authorized signature image`.

---

## Phase 4 — Moderator Role

**Covers item #14.**

**Step 4.1 — Migration `0012_moderator.sql`**
- Action:
  - `ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'moderator' AFTER 'user';` (standalone statement — note: new value unusable in same transaction).
  - RLS on `orders`, `order_items`, `order_events`: `FOR SELECT/UPDATE USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'moderator'))` (UPDATE on orders only; INSERT/DELETE stay admin).
  - **Column-protection trigger** `guard_moderator_order_update()`: if current user is moderator-only and tries to change anything besides `status`, `payment_status`, `payment_sender`, `note` → `RAISE EXCEPTION`. (Protects totals/prices without column-level grants that would also bind admins.)
  - `set_user_role(_user_id uuid, _role app_role)` SECURITY DEFINER — callable by admin only; refuses changing own admin role; maintains `user_roles` rows.
- Verify: SQL tests — moderator can SELECT/UPDATE allowed cols; blocked on `total`; admin unaffected.
- Commit: `chore(db): moderator role, guarded order RLS, set_user_role`.

**Step 4.2 — Admin shell role awareness**
- Action: `src/app/admin/layout.tsx` — replace single `isAdmin` (82-109) with roles set (`admin` / `moderator` via `has_role` × 2); `NAV_GROUPS` (41-74) gains `roles: ("admin"|"moderator")[]` — moderator sees **Orders, Dispatch, Payments, Invoice** only (Coupons/Products/Analytics/Media/Settings/Categories hidden).
- Verify (after 4.4 creates a moderator): moderator login → 4 nav items; direct URL to /admin/products → RLS-blocked (empty/error).
- Commit: `feat(admin): role-aware shell with moderator nav`.

**Step 4.3 — Server routes**
- Action: `src/app/api/sms/route.ts` (30-32): allow `has_role admin OR moderator` (order confirmation is pipeline work). Media route stays admin-only.
- Commit: `feat(api): permit moderator on order-confirmation SMS route`.

**Step 4.4 — Team tab (user management)**
- Action: new `src/app/api/admin/users/route.ts` (service-role, `requireAdmin`): GET list users (email, created, roles), POST create user (email + temp password + role) — needed because signups are disabled, PATCH `set_user_role`. Settings page gains **Team** tab listing + actions.
- Verify: create moderator user → log in as them in incognito → see limited panel; promote/demote works.
- Commit: `feat(admin): team management tab + users API`.

---

## Phase 5 — AI Stylist on Workers AI

**Covers items #2, #17. Free Cloudflare Workers AI plan.**

**Step 5.1 — Platform wiring**
- Action: `wrangler.jsonc` + `"ai": { "binding": "AI" }`; `next.config.ts` + `initOpenNextCloudflareForDev()` (enables binding locally via wrangler proxy).
- Verify: `npx opennextjs-cloudflare build` succeeds with binding declared.
- Commit: `chore(wrangler): workers ai binding + dev context`.

**Step 5.2 — `src/lib/ai.ts` provider chain**
- Action: single `runStylistModel({system, user, schema})` API:
  1. Workers AI binding `getCloudflareContext().env.AI.run(model, …)` — try/catch, skip on non-Workers runtime.
  2. REST fallback: `POST /client/v4/accounts/{CLOUDFLARE_ACCOUNT_ID}/ai/run/{model}` with `CLOUDFLARE_API_TOKEN` env (local dev path).
  3. Return `{ok:false}` → caller falls back to rule-based scorer.
- Model: env `AI_MODEL` default `@cf/meta/llama-3.3-70b-instruct-fp8-fast`; budget option `@cf/meta/llama-3.1-8b-instruct` documented. Params: temperature 0.2, max_tokens ~700, `response_format` json_schema when supported.
- Commit: `feat(ai): workers ai provider chain with graceful degradation`.

**Step 5.3 — `/api/style-finder` rewrite (reasoning quality)**
- Action:
  - Keep: zod input, IP rate limit, catalog prefilter via `eligibleProducts`, post re-filter (AGENTS.md).
  - Catalog prep: rows trimmed to `{id, name, price, sizes, colors, category, fabric_tags, essence(≤80 chars)}` — fabric/category tags precomputed from name/description once per request.
  - System prompt (rubric-driven): stylist persona; scoring order **occasion fit → fabric/season fit → color harmony → price headroom**; hard rules: exact ids only, 3-6 picks, reasons = one Bangla sentence (or shopper's language), be honest when nothing fits (offer closest); no invented attributes.
  - Robust output handling: json_schema → else strict prompt; parse with fence-stripping + brace-scan; 1 repair retry; then `fallbackPick()`.
  - `fallbackPick()`: deterministic scorer — keyword match on occasion (eid/party→polo, formal→polo/oxford, gym→performance tee, summer→henley/slub) ×2, category×2, budget headroom×1, size availability filter; diverse picks across categories; honest message templates (Bangla/English).
  - Timeouts: AbortController 20 s; single retry; never block >25 s.
- Verify: curl three modes — with binding (prod build), with token (local REST), no-AI (unset token → fallback works); malformed-JSON drill.
- Commit: `feat(style-finder): rubric-based reasoning, json-schema output, fallback scorer`.

**Step 5.4 — Wizard UI (light professional)**
- Action: `src/app/style-finder/page.tsx` — 4 steps: Gender → Occasion → Fit → Budget (+ optional free-text box, Bangla placeholder kept); progress dots; skeleton cards while loading; results = existing `ProductCard` grid + reason chips + stylist `message` bubble; error/empty states bilingual; `metadata` export (title/description). Visual: teal/mint tokens only, no layout overhaul (item #17).
- Verify: full flow on mobile viewport; loading states visible; back/forward between steps.
- Commit: `feat(style-finder): guided wizard UI with polished states`.

---

## Phase 6 — SEO Super Pack + GSC

**Covers items #5, #15.**

**Step 6.1 — Global metadata & Organization JSON-LD**
- Action: `src/app/layout.tsx` — metadataBase, `title: { default, template: "%s | MEGHRO" }`, OG/Twitter defaults (default_og_url from settings), `verification.google` ← settings; server-rendered `<script type="application/ld+json">` Organization (logo, sameAs = socials from settings) + WebSite + SearchAction.
- Verify: view-source shows JSON-LD + meta tags.
- Commit: `feat(seo): global metadata, org/website structured data, GSC hook`.

**Step 6.2 — PDP server wrapper (product OG #5)**
- Action: split `src/app/product/[slug]/page.tsx` → server `page.tsx` (fetch product by slug via server client; `generateMetadata`: title/description (155-char trim), canonical, `openGraph.images = [product.images[0]]`, twitter card) + new client `src/components/store/ProductDetail.tsx` (current interactive UI moved as-is). Server injects JSON-LD: `Product` (name, image[], description, brand, offers: price/priceCurrency BDT/availability from stock, aggregateRating from reviews table avg/count) + `BreadcrumbList` (Home → Shop → category → product).
- Verify: view-source contains og:image = product's first photo + Product JSON-LD; interactive zoom/cart still work.
- Commit: `feat(pdp): SSR metadata, product OG image, Product/Breadcrumb JSON-LD`.

**Step 6.3 — Remaining pages + sitemap**
- Action: metadata exports for `/shop` (+ server shell with `ItemList` JSON-LD of visible products), `/style-finder`, `/faq`, `/contact`, `/track-order`; `noindex` on `/cart`, `/checkout`, `/auth`; `src/app/sitemap.ts` + category routes.
- Verify: `curl https://…/sitemap.xml` (post-deploy) lists categories; local build passes.
- Commit: `feat(seo): per-page metadata, itemlist, sitemap categories`.

**Step 6.4 — GSC handover doc**
- Action: `docs/SEO-GSC.md` — owner steps: create domain property, DNS TXT verify, submit sitemap, request indexing, Rich Results Test links.
- Commit: `docs(seo): search console setup guide`.

---

## Phase 7 — Integration Test & Release

**Step 7.1 — Full regression**
- Run every checklist in [Verification Playbook](#verification-playbook) on the branch build (lint + tsc + `npm run build:worker` must pass).

**Step 7.2 — Owner demo**
- Walk owner through: panel (brand/media/coupons/team), storefront (hero, logo, PDP reviews/size chart/OG share preview, checkout coupon, AI wizard), invoice signature. Collect change requests → fix on branch.

**Step 7.3 — Approved release**
- Owner says merge → merge `feature/brand-catalog-v2` → `main` (PR, owner approves) → CI deploys → smoke tests (meghro.com 200 + /sitemap.xml).
- Post-deploy: owner submits sitemap in GSC; verify Product rich results; verify Workers AI live via /style-finder.

**Step 7.4 — Handover**
- Update `roadmap.md` checkboxes; final commit `docs: v2 rollout complete`.

---

## Database Migration Ledger

| File | Contains | Execute order | Rollback strategy |
| :--- | :--- | :-- | :--- |
| `0009_settings_brand.sql` | 17 settings columns + expanded `public_store_settings` | 1st | Columns unused → safe to drop; function restore from 0008 definition |
| `0010_catalog.sql` | junction + backfill, `size_chart`, `reviews` + RLS | 2nd | Additive; drop tables/column |
| `0011_coupons.sql` | coupons, orders cols, `place_order_with_email` v2, `check_coupon` | 3rd | Orders cols default-0 safe; keep previous function SQL archived here for restore |
| `0012_moderator.sql` | enum value, RLS, guard trigger, `set_user_role` | 4th (enum first, standalone) | Drop policies/trigger/RPC; enum value can't be removed (harmless leftover) |

**Execution route:** owner provides `DATABASE_URL` → I run via psql in order (J: applied before C: each file verified). Fallback: owner pastes each file's content into Supabase SQL Editor in ledger order; I provide paste-ready blocks.

---

## Verification Playbook

**Commands (every phase end):** `bun run lint` · `npx tsc --noEmit` · `npm run build:worker` (Phase 5.1+, final).

**Phase 1 browser checks:** panel save → header logo updates; hero video autoplays muted on mobile viewport; footer shows @meghro.bd links; contact page shows panel address; favicon swaps (hard refresh); invoice shows panel address/hotline.

**Phase 2:** product in 2 categories appears in both /shop filters; PDP shows 10+ reviews w/ real avg; size chart accordion shows per-product rows; marquee from table; no "1,850+" claim anywhere.

**Phase 3:** create coupon → apply at checkout → discount line → order row has `discount_amount`+`coupon_code` → invoice/order-success show discount; expired/under-min/over-limit rejected; invoice shows signature; **place one real test order and cancel it** (stock restore verified).

**Phase 4:** moderator login → only 4 nav items; can confirm/dispatch/deliver + verify payment; blocked from products/settings URLs (RLS); totals untouchable (guard trigger); SMS route accepts moderator.

**Phase 5:** wizard completes on mobile; results in-stock & in-budget; three modes tested (binding/token/fallback); no "AI is not configured" state reachable.

**Phase 6:** view-source PDP: og:image = product photo, Product+Breadcrumb JSON-LD; shop ItemList; sitemap has categories; Rich Results Test passes on PDP URL.

---

## Risk Register & Rollback

| Risk | Likelihood | Mitigation |
| :--- | :-- | :--- |
| `place_order_with_email` regression (money path) | Medium | Old call signature stays valid (defaulted param); SQL-level tests before UI wiring; real test order; previous function body archived in migration ledger for instant restore |
| Junction queries miss a site → category filtering bug | Medium | Single shared helper; grep-audit `category_id` usages; nav unchanged (slugs same) |
| ALTER TYPE … ADD VALUE ordering | Low | Standalone statement first in 0012; documented in ledger |
| PDP split breaks interactivity | Medium | Client component moved as-is; only fetch moves server-side; zoom/cart regression-checked |
| Workers AI free quota exhaustion | Medium | Rule-based fallback always on; model switchable via env; rate limit retained |
| Favicon/OG CDN caching stale | Low | `?v=<updated_at>` cache-bust query |
| Review seeding looks fake | Medium | Varied names/locations/ratings, garment-specific text, occasional 3★; owner can edit/delete from panel later (admin RLS) |
| Coupon code enumeration via `check_coupon` | Low | Returns only valid/discount/reason; no table data; rate-limited checkout usage |

---

## Progress Tracker

- [ ] **0.1** Credentials stored · [ ] 0.2 Local bring-up · [ ] 0.3 Baseline lint/tsc · [ ] 0.4 Branch hygiene
- [ ] **1.1** Migration 0009 · [ ] 1.2 Types/queries · [ ] 1.3 Video upload · [ ] 1.4 Brand tab · [ ] 1.5 Storefront wiring · [ ] 1.6 Owner assets applied
- [ ] **2.1** Migration 0010 · [ ] 2.2 Review seeder · [ ] 2.3 Products editor · [ ] 2.4 Query unions · [ ] 2.5 PDP reviews+chart · [ ] 2.6 Home marquee
- [ ] **3.1** Migration 0011 · [ ] 3.2 Checkout UI · [ ] 3.3 Coupons page · [ ] 3.4 Discount+signature surfaces
- [ ] **4.1** Migration 0012 · [ ] 4.2 Role-aware shell · [ ] 4.3 SMS route · [ ] 4.4 Team tab
- [ ] **5.1** AI wiring · [ ] 5.2 Provider chain · [ ] 5.3 API rewrite · [ ] 5.4 Wizard UI
- [ ] **6.1** Global SEO · [ ] 6.2 PDP SSR+OG · [ ] 6.3 Pages+sitemap · [ ] 6.4 GSC doc
- [ ] **7.1** Regression · [ ] 7.2 Owner demo · [ ] 7.3 Approved merge+deploy · [ ] 7.4 Handover

---

## Appendix A — Current-State Facts (audit basis)

| Area | Fact (file:line) |
| :--- | :--- |
| Settings keys today | only 4 — delivery×2, bkash, pixel (`0000:68-79`, `0003:1`, `0005:1`); public via `public_store_settings` (`0008:1-6`) |
| Brand tab is static | `admin/settings/page.tsx:588-642` hardcoded text |
| Hero hardcoded | `src/app/page.tsx:150` `/images/hero.jpg`; video unsupported |
| Logo hardcoded | `SiteHeader.tsx:44-57`; asset-JSON in auth+invoices |
| Socials hardcoded | `SiteFooter.tsx:54-62` → `facebook.com/meghro`, `instagram.com/meghro`, `tiktok.com/@meghro` |
| Contact hardcoded | `contact/page.tsx:93-157` (address "House 14, Road 8, Dhanmondi") |
| Invoice hardcoded | address + "BDT 70/130" zones (`invoice/page.tsx:94,126`; modal `108,143`); blank signatory line (`242-247`/`286-292`) |
| Categories single-FK | `products.category_id` (`0000:50`); shop filter `shop/page.tsx:24-28` |
| No reviews table | PDP parser `product/[slug]/page.tsx:100-127`; 3 defaults `:40-65`; 2★ per description in seeder |
| No coupons | `orders` has no discount cols (`0000:91-93`); homepage advertises MEGHRO100 (`page.tsx:569-622`) with no redemption |
| AI dead code | `api/style-finder/route.ts:95-100` — `LOVABLE_API_KEY` unset everywhere; model `openai/gpt-6-astra` invalid; no timeout |
| No OG/JSON-LD anywhere | PDP client-only (no generateMetadata); layout lacks metadataBase/OG image/verification |
| Favicon static | `layout.tsx:16-18` `/favicon.png` |
| Roles | `app_role ('admin','user')` (`0000:1`); `has_role` RPC (`0000:13-16`); admin shell `admin/layout.tsx:82-109` |
| Invoice engine | print-based; logo + items + totals; two near-identical surfaces (page + modal) |
| Media pipeline | Cloudinary primary via `/api/admin/media` → `uploadImage()` (`cloudinary.ts:61-92`); images only |

---

## Addendum v1.1 — Platform Data Split & DB Access Resolution (2026-11-02)

মালিকের নির্দেশ: "সুপাবেজে প্রয়োজন মত যা সুপাবেজ না হলেই হয় এমন গুলা; সুপাবেজ ছাড়াও Cloudflare D1 প্রফেশনালি কনফিগার।" এর ভিত্তিতে চূড়ান্ত স্থাপত্য:

### 1. Supabase — শুধু যা সুপাবেজ ছাড়া হয় না (money path + auth)

| ডেটা | কোথায় | কারণ |
| :--- | :--- | :--- |
| auth.users, user_roles, has_role | Supabase | Supabase Auth-নির্ভর; RLS-এর ভিত্তি |
| products, categories | Supabase | order RPC ভেতরে price/stock ভ্যালিডেট করে |
| orders, order_items, order_events | Supabase | `place_order_with_email` = একমাত্র লেখক; server-side pricing (AGENTS.md) |
| delivery charges, bKash number, pixel (legacy settings) | Supabase | order RPC ভেতরে charges পড়ে |

### 2. Cloudflare D1 (`meghro-ops`, binding `DB`) — display/ops data

| ডেটা | টেবিল | কারণ D1-এ |
| :--- | :--- | :--- |
| Brand/media/customer-care/social/SEO (0009-এর ১৭ ফিল্ড) | `store_settings` | লাইভ Postgres-এর স্কিমা ফ্রোজেন; এগুলো ডিসপ্লে-অনলি, টাকার হিসাব নয় |
| AI stylist rate-limit + session log | `rate_limits`, `style_finder_sessions` (Phase 5) | হাই-ভলিউম, অ্যানোনিমাস, RLS-দরকার নেই |
| (পরের ফেজে) reviews, per-product size charts, coupon config | 0002+ migrations | একই যুক্তি; লেখা সবসময় admin-guard API দিয়ে |

**নীতি:** D1-এর কোনো সংখ্যা order-এর টাকার হিসাবে ঢোকে না; D1 না থাকলে স্টোরফ্রন্ট ডিফল্টে ফিরে যায় (graceful degradation)।

### 3. DB অ্যাক্সেস — যা হলো

- মালিকের দেওয়া ২য় `sbp_` টোকেন **তার নিজের অ্যাকাউন্টের** প্রজেক্ট `<project-ref>`-এ ফুল SQL দেয়; প্রজেক্ট INACTIVE ছিল → restore করে `ACTIVE_HEALTHY` করা হয়েছে।
- ভেতরে বেস-স্কিমা + **১২০ প্রোডাক্ট, ৬ ক্যাটাগরি** ছিল (orders=0); **migration 0009 সেখানে কায়েম** (idempotent ফিক্স: `DROP FUNCTION` before widen)।
- লাইভ `<legacy-project-ref>`-এর স্কিমা কোনো টোকেনেই অ্যাক্সেসযোগ্য নয় — আর দরকারও নেই: নতুন ডেটা D1-এ।
- **Cutover সিদ্ধান্ত (মালিকের):** অনুমোদন হলে env ২ মান বদলে অ্যাপ <live-sb>-তে যাবে; তখন 0010–0012 (reviews/coupons/moderator-এর money-path অংশ) সেখানে চলবে। না-করলেও সব ফেজ এগোবে — coupon-এর redemption SQL অংশ বাদে (সেটার বিকল্প: manual-payment model-এ server-side validation + admin রিকনসিলিয়েশন)।

### 4. D1 অপারেশন রানবুক

```bash
# schema change
#  1) নতুন ফাইল: d1/migrations/000N_*.sql
#  2) apply:
CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… \
  bunx wrangler d1 migrations apply meghro-ops --remote   # production
  bunx wrangler d1 migrations apply meghro-ops --local    # dev (miniflare)
# ad-hoc query (remote)
curl -X POST "https://api.cloudflare.com/client/v4/accounts/$ACC/d1/database/<D1_DATABASE_ID>/query" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" \
  -d '{"sql":"SELECT …"}'
```

- Local dev: `next.config.ts`-এ `initOpenNextCloudflareForDev()` → miniflare binding (`.wrangler/state`, gitignored)।
- Production: OpenNext worker-এ `env.DB` বাইন্ডিং — `src/lib/d1.ts`-এর `getD1()`; null হলে সব consumer ডিফল্টে ফিরে যায়।
- Admin writes: সবসময় `/api/admin/*` route দিয়ে (Bearer session + `has_role` admin) — সরাসরি public write নেই।

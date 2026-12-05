# ENGINE_SPEC.md — Meghro E-Commerce Engine Contract (portable to JxShoes/D1)

> Extracted under READ-ONLY Mode B discovery (2026-12-05). This is the **behavioral
> contract** the JxShoes rebuild must honor on 100% Cloudflare (G2 = D1
> reimplementation). Every rule below cites the source file that implements it today.
> Source of truth = code, not docs; where docs and code disagree, code wins and the
> disagreement is noted. Nothing here may be shipped as Meghro data — schema/rules
> only, no catalog rows, no images, no keys.

## 0. Sources

| Layer | Files |
|---|---|
| Postgres schema & logic | `drizzle/migrations/0000…0014_*.sql` (15 steps + a second 0011) |
| D1 ops schema | `d1/migrations/0001_init.sql`, `0002_vault.sql` |
| Server logic in TS | `src/app/api/**` (9 routes), `src/lib/**` |
| Client contract | `src/app/{checkout,pay,track-order,cart,shop,product,style-finder}` pages, `src/lib/{cart,store,catalog,meta-pixel}.ts(x)` |
| Business rules prose | `AGENTS.md` (18 rules), `docs/WORKFLOWS.md`, `docs/DATABASE_AND_SECURITY.md` |
| History/decisions | `docs/TODO.md`, `docs/IMPLEMENTATION-PLAN.md` (incl. Addendum v1.1 platform data split) |

---

## 1. Data model

### 1.1 PostgreSQL (Supabase) — money + catalog + auth

**enum `app_role`** = `'admin' | 'user'` (+ `'moderator'` added by 0013; enum values in
`types.ts` Constants lag at `["admin","user"]` — code drift, harmless).

**`user_roles`** (0000): `id uuid PK` · `user_id uuid → auth.users ON DELETE CASCADE NOT NULL` ·
`role app_role NOT NULL` · `UNIQUE(user_id, role)`. Note: 0013's `set_user_role` deletes
existing rows before insert → **single role per user in practice**, despite UNIQUE allowing
multiple. RLS: own-rows SELECT for authenticated; service_role all.

**`categories`** (0000): `id uuid PK` · `name text NOT NULL` · `slug text UNIQUE NOT NULL` ·
`image_url text NULL` · `sort_order int NOT NULL DEFAULT 0` · `created_at timestamptz DEFAULT now()` ·
`size_chart jsonb NULL` (0011_category_size_chart: `{"rows":[{size,chest,length,shoulder,sleeve}]}`).

**`products`** (0000 + 0002 + 0010): `id uuid PK` · `name` · `slug UNIQUE` ·
`description text DEFAULT ''` (legacy products embed a `Customer Feedback:` block parsed
client-side as review fallback — ProductDetail.tsx:75-101) · `category_id uuid → categories
ON DELETE SET NULL` (primary category) · `price numeric(10,2) NOT NULL` · `sale_price
numeric(10,2) NULL` · `sizes text[] DEFAULT '{S,M,L,XL,XXL}'` · `colors text[] DEFAULT '{}'` ·
`images text[] DEFAULT '{}'` · `stock int DEFAULT 100` · `featured bool DEFAULT false` ·
`active bool DEFAULT true` · `created_at` · `low_stock_threshold int NOT NULL DEFAULT 10` (0002) ·
`size_chart jsonb NULL` (0010).

**`product_categories`** (0010): junction `product_id → products CASCADE` ·
`category_id → categories CASCADE` · `PK(product_id, category_id)` · `created_at`.
Backfilled from primary category. **Category membership = primary ∪ junction**
(`src/lib/catalog.ts`).

**`settings`** (0000+0003+0005+0009): singleton `id int PK CHECK (id=1)` ·
`delivery_inside_dhaka numeric DEFAULT 60` · `delivery_outside_dhaka numeric DEFAULT 120` ·
`bkash_number text DEFAULT ''` (0003) · `meta_pixel_id text DEFAULT ''` (0005) ·
17 brand columns (0009, all `text DEFAULT ''`): `brand_name, tagline, hotline_phone,
contact_email, shop_address, business_hours, whatsapp_number, facebook_username,
instagram_username, tiktok_username, logo_url, favicon_url, default_og_url,
hero_media_url, hero_media_type (''|'image'|'video' CHECK), invoice_signature_url,
gsc_verification`.

**`orders`** (0000 + 0003 + 0006 + 0012): `id uuid PK` · `order_number bigint UNIQUE
DEFAULT nextval('order_number_seq')` — **sequence starts at 1001** · `customer_name,
phone, address, area text NOT NULL` · `inside_dhaka bool NOT NULL` · `note text NULL` ·
`subtotal, delivery_charge, total numeric(10,2) NOT NULL` · `status text CHECK
('pending','confirmed','shipped','delivered','cancelled') DEFAULT 'pending'` ·
`created_at` · (0003) `payment_status text CHECK ('unpaid','submitted','verified')
DEFAULT 'unpaid'` · `payment_sender text NULL` · `payment_submitted_at timestamptz NULL` ·
`confirmation_sms_sent_at timestamptz NULL` · (0006) `customer_email text NULL CHECK
(valid email, ≤254)` · (0012) `discount_amount numeric DEFAULT 0` · `coupon_code text DEFAULT ''`.

**`order_items`** (0000): `id uuid PK` · `order_id → orders CASCADE NOT NULL` ·
`product_id → products ON DELETE SET NULL` · `product_name text NOT NULL` (snapshot!) ·
`size text NULL` · `color text NULL` · `unit_price numeric NOT NULL` (snapshot of
`coalesce(sale_price, price)` at order time) · `quantity int NOT NULL`.

**`order_events`** (0004): `id` · `order_id → orders CASCADE` · `action text` ·
`actor_email text NULL` (from JWT email; 'customer' when none) · `created_at` ·
index `(order_id, created_at)`. Actions emitted: `placed`, `status:<s>`,
`payment:<submitted|verified|unpaid>`.

**`coupons`** (0012): `id uuid` · `code text UNIQUE CHECK (upper-case, 3–30 chars,
[A-Z0-9_-])` · `type CHECK ('percent','fixed')` · `value numeric CHECK (>0; percent ≤100)` ·
`min_subtotal numeric DEFAULT 0` · `max_discount numeric NULL` · `usage_limit int NULL` ·
`used_count int DEFAULT 0` · `expires_at timestamptz NULL` · `active bool DEFAULT true` · `created_at`.

**`reviews`** (0010 + 0014): `id` · `product_id → products CASCADE` · `rating int CHECK 1..5` ·
`title DEFAULT ''` · `body DEFAULT ''` · `author_name text NOT NULL` · `location DEFAULT ''` ·
`verified bool DEFAULT false` · `created_at` · (0014) `approved bool DEFAULT true` ·
index `(product_id, created_at DESC)`.

### 1.2 Cloudflare D1 (`meghro-ops`, binding `DB`) — display/ops only

- **`store_settings`** (d1/0001): singleton `id=1`; same 17 brand columns as Postgres 0009
  (text, `CHECK hero_media_type IN ('','image','video')`); `updated_at unixepoch`.
  Scope rule (header comment): **D1 holds NON-MONEY display/ops data only** — the money
  path stays in Postgres. *JxShoes G2 breaks this split deliberately (owner constraint 1).*
- **`rate_limits`**: `key TEXT PK, count INT, window_start INT, expires_at INT` (fixed-window,
  lazy cleanup on write; intended for style-finder IP hashes — **wired but not actually used
  by the route**, which uses the in-memory limiter instead; verified).
- **`style_finder_sessions`**: `id AUTOINCREMENT, answers JSON, picks JSON, source
  ('binding'|'rest'|'rules'), latency_ms, session_hash, created_at` (**never written by the
  current route** — table provisioned for Phase 5, logging not implemented; verified).
- **`vault_secrets`** (d1/0002): `PK(scope, field)`; `value_enc` = base64(iv(12B)‖ciphertext‖tag(16B))
  AES-256-GCM; scopes `payment:{bkash_direct|nagad_direct|sslcommerz|cod_engine}` and
  `courier:{steadfast|pathao|redx|paperfly}`; field whitelists in `vault.server.ts`.
- **`vault_meta`**: `key PK ('pin_hash'|'pin_salt'), value, updated_at`.

### 1.3 Storage (Supabase Storage)

Private bucket `product-images`; admin-only RLS (0001); product rows store **signed URLs**
(AGENTS.md says 10-year signed URLs in `products.images`). Superseded in practice by
Cloudinary absolute URLs (media route) — mixed provenance.

---

## 2. RPC contracts (Postgres SECURITY DEFINER) — the money path

All follow the pattern: `SECURITY DEFINER`, `SET search_path = public`, explicit
`REVOKE … FROM PUBLIC` + `GRANT EXECUTE TO anon, authenticated` (or admin-only).

### 2.1 `place_order(_name, _phone, _address, _area, _inside_dhaka, _note, _items jsonb) → bigint`
1. Validates: name/phone/address non-empty; name ≤100, phone ≤20, address ≤500, note ≤500.
2. `_items` must be a JSON array, 1…50 entries.
3. Reads delivery fee from settings (inside vs outside).
4. Inserts `orders` row (gets order_number from sequence, default nextval → #1001+).
5. Per item: `q = clamp(quantity, 1, 20)`; product must exist AND be `active`; item price
   = `coalesce(sale_price, price)` (server truth — client totals ignored); size truncated
   to 10 chars, color to 30.
6. Updates order subtotal/total.
7. Returns `order_number`.
Stock reservation happens via `order_items` INSERT trigger (§3), so the whole flow is one
transaction; failure rolls back everything.

### 2.2 `place_order_with_email(… + _email, _coupon_code DEFAULT NULL) → bigint` (v2, 0012)
- Email: lower/trim, regex `^[^ @]+@[^ @]+\.[^ @]+$`, ≤254.
- Pre-computes subtotal with the SAME clamps/rules as 2.1 so coupon validation matches final math.
- Coupon (if code non-blank, upper/trim): must exist, be `active`, not expired,
  `used_count < usage_limit`, subtotal ≥ `min_subtotal`; discount = `percent` →
  `round(subtotal×value/100)` (capped by `max_discount`) else `fixed`; clamped to `[0, subtotal]`.
- Calls `place_order`; then **atomic redemption**: `UPDATE coupons SET used_count =
  used_count+1 WHERE code = ? AND (usage_limit IS NULL OR used_count < usage_limit)
  RETURNING code` — guard prevents over-redemption under concurrency; failure raises →
  whole order rolls back.
- Applies discount: `orders.discount_amount = _disc, coupon_code = _code, total = total − _disc`.
- Saves customer_email. Returns order_number.
- 8-arg legacy signature kept callable for published clients.

### 2.3 `track_order(_order_number bigint, _phone text) → (order_number, status, placed_at)`
Public tracking: requires order number **and** phone whose digits (non-digits stripped)
match exactly; phone digit-length must be 7–15, ≤30 chars raw. Returns at most 1 row;
no items, no PII beyond status/date. (Never expose order rows directly — AGENTS.md rule 7.)

### 2.4 `delivery_payment_info(_order_number, _phone) → (order_number, delivery_charge, payment_status, bkash_number)`
Shopper-safe join of order + settings.bkash_number; same phone-digit guard as 2.3.

### 2.5 `submit_delivery_payment(_order_number, _phone, _sender) → bool`
Sender must match BD mobile regex `^(88)?01[3-9][0-9]{8}$` after digit-strip. Updates
`payment_sender`, `payment_status='submitted'`, `payment_submitted_at=now()` only when
order matches phone, payment not already `verified`, status not `cancelled`. Returns FOUND.

### 2.6 `public_store_settings() → 19 columns`
Shopper-safe settings subset: delivery×2, meta_pixel_id + 16 brand fields (0009) —
**`invoice_signature_url` intentionally excluded** (admin-only; must not be publicly
enumerable). New settings columns stay private by default (AGENTS.md rule 15).

### 2.7 `check_coupon(_code, _subtotal) → (valid bool, discount numeric, reason text)`
Read-only preview for checkout UI. Reasons: `invalid|inactive|expired|usage_limit|
min_subtotal|ok`. Same math as 2.2. No table enumeration.

### 2.8 `public_review_stats() → (total, avg_rating)`
`COUNT(*), ROUND(AVG(rating),1)` over `reviews WHERE approved` (0014) — honest aggregate,
never fabricated counts (AGENTS.md "never fabricate visitor/review numbers").

### 2.9 `has_role(_user_id, _role) → bool`
Exists check on `user_roles`. Callable inside RLS; also called by every admin API route guard.

### 2.10 `set_user_role(_user_id, _role) → void` (0013)
Admin-only (verifies caller via `auth.uid()`); **refuses to demote your own admin account**;
replaces all role rows for the user (single-role semantics).

---

## 3. Triggers (Postgres) — invariants D1 must reimplement in code

| Trigger | Behavior |
|---|---|
| `handle_new_user_role` (0000) | **First user to sign up becomes admin** (insert on auth.users). Signup later disabled in Supabase settings (roadmap; verified by signup-policy test intent); team members created admin-side via `/api/admin/users`. |
| `validate_product_inventory` (0002) | Rejects `stock < 0` or `low_stock_threshold < 0` on products INSERT/UPDATE. |
| `reserve_order_item_stock` (0002) | On `order_items` INSERT: `UPDATE products SET stock = stock − q WHERE id AND active AND stock ≥ q`; **raises when insufficient** → rolls order back. |
| `sync_cancelled_order_stock` (0002) | On orders status change into/out of `cancelled`: restore or re-reserve stock per product (raise if re-reserve fails). |
| `log_order_event` (0004) | On orders INSERT → event `placed`; on status/payment_status change → `status:*` / `payment:*` events with actor email (JWT) or 'customer'. |
| `guard_moderator_order_update` (0013) | Moderator may only UPDATE `status, payment_status, payment_sender, note` (+ payment_submitted_at implicitly via column list — see guard); admin/service bypass. |
| storage RLS (0001) | Private bucket product-images: admin-only SELECT/INSERT/DELETE. |

**REVOKE EXECUTE** from anon/authenticated on all internal trigger functions (0007).

---

## 4. RLS policy matrix (what the server-side authz layer must reproduce)

| Table | anon/public | authenticated | admin | moderator |
|---|---|---|---|---|
| products | SELECT where `active` | same | all | — |
| categories | SELECT only when has active product (0008) | same | all | — |
| product_categories | SELECT (public) | | all | — |
| orders / order_items | — (track_order RPC only) | — | SELECT/UPDATE/INSERT/DELETE (0013 splits) | SELECT + UPDATE(limited cols) |
| order_events | — | — | all | SELECT |
| coupons | **no policy at all** (invisible) | — | all | — |
| reviews | SELECT where `approved` (0014) | same | all | — |
| settings | — (public_store_settings RPC only) | — | SELECT/UPDATE | — |
| user_roles | — | SELECT own | (service) | — |

---

## 5. Role & account rules

- Roles: `admin` (full), `moderator` (orders/dispatch + confirm-payment + SMS trigger
  only; column-guarded), `user` (no admin access).
- First-signup-admin bootstrap (0000 trigger). Signups disabled at provider level;
  team creation via admin API (temp password, must change).
- Moderator nav = Orders & Invoices + Dispatch Queue only (admin/layout.tsx NAV_GROUPS `roles`).
- Admin gate today is **client-side only** in `admin/layout.tsx` (redirect to /auth);
  real enforcement is RLS on data + `requireAdmin` guards on API routes. **JxShoes must
  make enforcement server-side per request.**

---

## 6. AGENTS.md rules → JxShoes obligations (verbatim mapping)

| # | Rule (condensed) | Port obligation |
|---|---|---|
| 1 | Guest checkout via `place_order` security-definer; never insert orders from client | Server route `/api/orders` doing the same validation inside one D1 `batch()` |
| 2 | `place_order_with_email` validates email transactionally | Same, plus email saved atomically |
| 3 | Admin via `has_role`; first signup auto-admin | users table + first-admin bootstrap (setup token, not open signup) |
| 4 | Private media bucket; 10-yr signed URLs stored in products.images | R2 private bucket + presigned GET URLs or public custom-domain route |
| 5 | Cart in localStorage until checkout | Keep (jxshoes_cart) |
| 6 | Tracking via narrow RPC order#+phone; never expose order rows | Server route with same guard |
| 7 | Inventory reserved transactionally, restored on cancel; per-product thresholds | D1 batch stock guard + restore; alerts from `low_stock_threshold` |
| 8 | Live shopper counts via Realtime Presence, dedup by browser identity, never fabricate | Durable Object presence (replaces Supabase Realtime) |
| 9 | AI picks re-filtered server-side against active/in-stock/in-size/in-budget | Keep exactly (style-finder route) |
| 10 | bKash manual: narrow submit RPC; admin verifies; SMS at most once per order | Same flow; `confirmation_sms_sent_at` idempotency |
| 11 | Sitemap from route-level decisions; auth subtree excluded; paginated session-free reads | Sitemap route reading D1 active products |
| 12 | ProductPhoto zoom: pointer-follow, reset on exit/change; touch unaffected | Keep component |
| 13 | Order emails: public server fn re-verifies order#+phone, 30-min window, idempotent per order | Queue consumer with same guards |
| 14 | Settings admin-read only; shoppers get narrow fields; bkash only via delivery_payment_info | Public settings API whitelist (19 fields, no signature) |
| 15 | Categories visible only with active product | Category query join |
| 16 | Trigger EXECUTE revoked; only intended RPCs callable | No RPC layer in D1 — authz enforced in TS route layer |
| 17 | Business logic in PG functions/RLS; any D1 migration must reimplement as server-side checks | **This document is that reimplementation spec** |

---

## 7. Client-side engine contracts

- **Cart** (`src/lib/cart.tsx`): localStorage key **`meghro-cart`** (→ `jxshoes-cart`);
  `CartItem {product_id, slug, name, image, price, size, color, quantity}`; qty clamps
  1–20; merge by (product_id,size,color); count = Σ qty; subtotal = Σ price×qty (display only).
- **Checkout validation** (zod): name 2–100; email (trim, lower, ≤254); phone
  `^(\+?88)?01[3-9]\d{8}$`; address 5–500; area 2–100; note ≤500 optional. Delivery toggle
  inside/outside Dhaka; totals display-only with Bangla note "server verifies final math".
- **Coupon deep-link**: `/checkout?coupon=CODE` prefills + auto-applies; UI copy Bangla
  reason map (invalid/inactive/expired/usage_limit/min_subtotal).
- **pay page**: `sessionStorage['meghro-pay-phone']` carries phone from checkout → pay page.
- **track-order**: order number parse `^#`-strip, safe-int; auto-refresh every 30s while
  tab visible; 4-step progress UI (pending→delivered), cancelled special-case.
- **Meta Pixel** (`src/lib/meta-pixel.ts`): init only when pixel id `^\d{5,20}$`; region
  gate via `/cdn-cgi/trace` (skip EU/EEA+CH+GB consent regions; XX/T1 → skip in prod);
  events: PageView (per route change), ViewContent, AddToCart, InitiateCheckout, Purchase
  (with `eventID order-<num>` for dedup).
- **Live visitors** (Supabase Realtime Presence): dedup by browser identity; cleanup on
  visibility/unmount; counter = distinct presences. *JxShoes: Durable Object.*
- **Cookie consent**: localStorage `meghro_cookie_consent` (`accepted`/`necessary_only` + date);
  banner after 1.2s; only then pixel fires (init is gated by region, not consent —
  **gap: consent is not actually wired to pixel init**; keep as improvement).
- **Style-finder wizard**: 4 steps (Who/Occasion/Fit/Budget + free text ≤500); POSTs
  `{text, occasion, size ≤5, maxBudget ≤1,000,000}`; skeleton loaders; reason chips.
- **Header/footer**: categories nav from DB (fallback 5 apparel cats); settings-driven
  brand/logo/socials with fallback chain.

## 8. Server route contracts (TS)

| Route | Method | Guard | Behavior |
|---|---|---|---|
| `/api/style-finder` | POST | IP rate limit 15/min (in-memory!) | zod input; fetch active products; `eligibleProducts` filter (active, stock>0, ≤budget, size match); AI 3-tier (binding→REST→rules) with strict-JSON brace-scan parse + 1 repair; **re-filter picks against pool**; ≤6 picks; honest empty message (Bangla) |
| `/api/order-email` | POST | IP rate limit 10/min | order#+phone-digit verify (last 11 digits); **30-min window** from created_at; idempotency key `order-placed-<order id>`; renders `order-placed` react-email; sends via Lovable (→ replace) |
| `/api/sms` | POST | Bearer → admin OR moderator | bulksmsbd.net GET `?api_key&type=text&number&senderid&message`; BD number → `88` prefix; message = order#, total−delivery due; sets `confirmation_sms_sent_at` (once); 503-clean when key absent |
| `/api/public/settings` | GET | public | merged settings (RPC ∪ D1), `Cache-Control: public, max-age=15, swr=60`, `{}` on failure |
| `/api/admin/brand-settings` | GET/PUT | `requireAdmin` (Bearer → getUser → has_role) | D1 store_settings upsert (whitelist 17 fields, sanitize, merge); invalidates 30s isolate cache |
| `/api/admin/media` | GET/POST/DELETE | requireAdmin + Cloudinary configured | upload image ≤10MB / video ≤20MB (mp4/webm/mov); folders products/categories/media; list w/ usage counts; destroy by ids |
| `/api/admin/vault` | GET/PUT | requireAdmin + unlock token (HMAC TTL 15 min) | masked secrets read; whitelist fields; empty secret = keep; overwrite mode/autoDispatch/webhookUrl |
| `/api/admin/vault/unlock` | POST | requireAdmin + PIN rate limit 5/5min | verifies PBKDF2 PIN; returns TTL token; 409 setupRequired if no PIN enrolled |
| `/api/admin/vault/pin` | PUT | requireAdmin | first-use enrollment or change (verify current); PIN 4–12 chars; fresh salt |
| `/api/admin/users` | GET/POST/PATCH | requireAdmin | list users+roles; create w/ temp password (≥8) + role; set_user_role (no self-demote) |

## 9. Vault subsystem (D1) — keep as-is for JxShoes

AES-256-GCM field encryption (key = `VAULT_ENCRYPTION_KEY` Worker secret, base64-32B);
PBKDF2-SHA256 100k iterations PIN (salt 16B hex, hash 32B hex); unlock token =
`unlock:<expiryMs>.<HMAC-SHA256(b64url)>` TTL 15 min; scope/field whitelists
(`PAYMENT_FIELDS`, `COURIER_FIELDS`); masked display `••••1234`; `scopeIsConfigured`
honesty flag. Tests: 16/16 pass (round-trip, tamper, distinct IVs, PIN, TTL, masking).

## 10. Settings field inventory (single source for JxShoes D1)

Public (19, via public_store_settings / brand row): delivery×2, meta_pixel_id, brand_name,
tagline, hotline_phone, contact_email, shop_address, business_hours, whatsapp_number,
facebook/instagram/tiktok_username, logo_url, favicon_url, default_og_url, hero_media_url,
hero_media_type, gsc_verification.
Admin-only: invoice_signature_url, bkash_number (bkash is exposed ONLY through
delivery_payment_info after order#+phone match).
Secrets (env, never DB): SUPABASE_* (drop in JxShoes), CLOUDINARY_URL (drop → R2),
VAULT_ENCRYPTION_KEY, SMS_API_KEY, SMS_SENDER_ID, SMS_API_URL (bulksmsbd default),
WORKERS_AI_MODEL, CLOUDFLARE_API_TOKEN/ACCOUNT_ID (REST fallback + deploy).
Hard-coded brand facts that must MOVE to settings (violations found): footer fallback
hotline `+880 1884-445550` & email `meghro@gmail.com`; contact fallbacks (address
"House 14, Road 8, Dhanmondi", whatsapp 8801884445550, hours); ProductDetail WhatsApp
fallback; shipping page 70/130; order-success "MEGHRO" strings; auth/admin logos;
homepage `MEGHRO100` coupon copy + deep-link; PDP "3-Day Exchange" copy; JSON-LD
`brand: MEGHRO`, BASE_URL meghro.com (layout, product page, sitemap, robots).

## 11. Email/SMS flows (to move to Queues in JxShoes)

- Order-placed email: react-email template (items, subtotal, delivery, total, address,
  track-order mention); sent via Lovable API (LOVABLE_API_KEY) — **remove**; replacement
  decision pending (Cloudflare Email Sending beta vs external provider).
- Confirmation SMS: admin-triggered on payment verify; once per order; BD-normalized number.
- Suppression/idempotency: order email idempotency key; SMS via timestamp column.

## 12. SEO contract

- `robots.ts`: allow `/`, disallow `/admin /auth /cart /checkout /pay /order-success`; sitemap URL.
- `sitemap.ts`: static routes (14) + categories (sort_order) + all active product slugs
  (paginated 1000/range); degrades to static-only on failure.
- Root layout `generateMetadata`: brand_name/tagline/OG (default_og_url fallback), favicon
  (+`?v=` cache-bust via `bumpedAt` — **not currently passed**: minor gap), GSC verification,
  metadataBase (hard-coded meghro.com — must become settings site_url).
- Organization + WebSite JSON-LD (sameAs = socials, contactPoint when hotline set).
- PDP: server `generateMetadata` (title, ≤155 desc from description minus feedback block,
  canonical, og:image = product.images[0]); Product JSON-LD (offers BDT, availability from
  stock, aggregateRating only when reviews exist) + BreadcrumbList (Home→Shop→Category→Product).
- **Static prerender bakes fallback brand** (see DISCOVERY §5.1) — must be fixed in port.

## 13. Admin surface inventory (17 routes)

`/admin` dashboard (date picker, per-status counts, revenue, low-stock alerts, invoice
modal) · `orders` (filter by status, status transitions, payment verify/unpaid, SMS
trigger, activity history, invoice) · `orders/invoice` (printable, settings-driven brand,
discount row, signature image) · `dispatch` (queue + mark shipped, one-by-one) ·
`payments` + `courier` (vault consoles, locked-badge in nav, real persistence) ·
`products` (CRUD, multi-category chips, size-chart editor, photo editor w/ Cloudinary
transformations, stock/threshold, low-stock/sold-out filters) · `categories` (CRUD, sort
swap, image, category size chart) · `coupons` (CRUD, pause) · `reviews` (approve/hide,
edit, delete, filters) · `customers` (aggregated by phone, Dhaka filter) · `media`
(grid/list, upload queue, Cloudinary, usage counts, demo library fallback) · `analytics`
(date range charts) · `api` (locked placeholder) · `settings` (6 tabs: logistics, payment,
marketing, vault, brand, team) · `auth` (sign-in only).

## 14. Constants & limits (enforce identically in JxShoes)

| Limit | Value |
|---|---|
| Item qty clamp | 1–20 per line |
| Cart lines | ≤50 per order |
| name/phone/address/note | 100/20/500/500 |
| email | ≤254, regex-validated, lower/trim |
| size/color stored | left 10 / left 30 |
| order numbers | sequence from 1001 |
| delivery zones | exactly 2 (inside/outside Dhaka), fees from settings |
| coupon code | 3–30, `[A-Z0-9_-]`, stored upper; percent ≤100 |
| review rating | 1–5; public = approved only |
| PIN | 4–12; PBKDF2 100k |
| vault field | ≤600 chars |
| media caps | image 10MB, video 20MB (mp4/webm/mov) |
| brand field caps | see `brand-settings.ts` MAX_LENGTH map |
| rate limits (current) | style-finder 15/min/IP (memory), order-email 10/min/IP (memory), vault PIN 5/5min/IP (memory) |
| Workers AI | llama-3.3-70b-instruct-fp8-fast, temp 0.4, 1200 tokens, 20s timeout |
| cache | public settings 15s + SWR 60s (client staleTime 60s); D1 brand isolate cache 30s |

## 15. Environment inventory (Meghro) → JxShoes target

| Meghro var | Disposition in JxShoes |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL / ANON_KEY | **delete** (48 importing files rewired to server APIs) |
| SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY | **delete** (auth+data → D1) |
| CLOUDINARY_URL | **delete** → R2 binding + S3 API for tooling |
| VAULT_ENCRYPTION_KEY | keep (wrangler secret) |
| SMS_API_KEY / SMS_SENDER_ID / SMS_API_URL | keep (BD gateway; owner key) |
| WORKERS_AI_MODEL | keep |
| CLOUDFLARE_API_TOKEN / ACCOUNT_ID | keep (release script; REST AI fallback optional) |
| LOVABLE_* (API_KEY, SEND_URL, CRON_SECRET) | **delete** |
| workers.dev name | `meghro` → `jxshoes` (availability check at first deploy) |

## 16. JxShoes G2 port map (D1 reimplementation)

| Meghro mechanism | JxShoes replacement |
|---|---|
| SECURITY DEFINER RPCs | Server routes calling D1 through a single `db` service layer; **`D1 batch()` transactions** for order place/cancel/coupon-redeem |
| RLS | Explicit per-route authz guards (session → role → column policy) + tests per protected action |
| Supabase Auth | Own session auth (D1 `users`/`sessions`, PBKDF2 password hash, HttpOnly+Secure+SameSite cookies, rotation); Turnstile on login |
| auth.users first-admin trigger | Seeded setup flow (first-run enrollment via one-time token) |
| Supabase Realtime Presence | Durable Object (`live-visitors`) |
| In-memory rate limiters | Durable Object counters (or KV) + keep D1 `rate_limits` for audit |
| Cloudinary | R2 bucket + admin upload route (same caps) + public object routes |
| Lovable email | Queues producer/consumer; provider adapter (CF Email Sending beta or external — decision pending) |
| Supabase Storage signed URLs | R2 presigned or /media/<key> route |
| GitHub Actions CD | `npm run release` local script (owner constraint 3) |
| Postgres `numeric(10,2)` | SQLite `REAL`/`INTEGER` (store BDT poisha-free: prices are integers in practice; keep 2-dp formatting client-side) — **decision for G2 ADR** |
| `text[]` arrays (sizes/colors/images) | SQLite JSON text columns |
| `timestamptz` | unixepoch seconds (D1 pattern, matches meghro-ops) |

## 17. Known engine gaps to fix during port (owner constraints)

1. Settings build-time baking on prerendered routes (DISCOVERY §5.1) → per-request render.
2. Shipping page fee drift (70/130 vs DB 60/120) → fees single-sourced from settings.
3. Fake contact form → real queue-backed contact messages or removal.
4. In-memory rate limits → distributed.
5. Pixel not gated on cookie consent → wire consent before init.
6. Hard-coded brand facts list (§10) → settings + OWNER_INPUTS placeholders.
7. ci.yml corruption — moot (GitHub Actions removed in JxShoes), noted for the record.
8. `style_finder_sessions`/D1 `rate_limits` tables unused → either implement or drop in port.

# Changelog

All notable changes to JxShoes. Format per Keep a Changelog; dates are
UTC+6 (Asia/Dhaka). Deploy version ids refer to the staging Worker
(https://jxshoes-staging.standby-app.workers.dev).

## [0.2.0] — 2026-12-05 — G2: D1 engine port (the money path on Cloudflare)

The whole commerce engine now runs on Cloudflare D1/R2/Queues/Durable
Objects/Workers AI behind the repository layer. 89 tests green; full
order lifecycle verified end-to-end on staging (41 checks). Deployed
staging (main + ops Worker).

### Added
- D1 schema (migrations 0003 core + 0004 guards): STRICT tables with
  FKs/CHECKs/indexes; INTEGER BDT money; JSON arrays; unixepoch stamps;
  order numbers from a counter row bumped inside the same batch
  (seeded 1000 → first order 1001).
- Atomic money path in ONE `D1 batch()`: guard INSERTs (CHECK ok=1)
  convert failed conditions into statement failures so the whole batch
  rolls back — conditional stock reservations, coupon redemption with
  over-redemption guard, snapshot pricing, 'placed' history events with
  actors; cancel/restore with guarded re-reserve; precise 409 reason
  codes.
- Own session auth: PBKDF2-SHA256 (per-user salt, 100k iterations,
  constant-time), 256-bit tokens stored hashed, HttpOnly+Secure+
  SameSite cookies, idle 7d/absolute 30d expiry, 12h rotation,
  logout-all, no public signup, one-time BOOTSTRAP_ADMIN_TOKEN
  bootstrap, admin invites with forced change, optional TOTP
  (encrypted at rest), login rate limit + optional Turnstile.
- Authorization matrix (`src/server/auth/guard.ts`): admin/moderator/
  user per route and per object; moderator = orders only with the
  engine's column policy; CSRF via custom header or fetch-metadata.
- Browser-side HTTP repositories (same interfaces) — the client data
  path with zero direct database access.
- Storefront + admin API surface: /api/store/*, /api/orders,
  /api/coupons/check, /api/track-order, /api/delivery-payment,
  /api/auth/*, /api/admin/{products,categories,orders,reviews,coupons,
  settings,users,media,ai-check}.
- Media on R2: admin upload with MIME sniffing + caps (10MB image /
  20MB video), SHA-256 content-hash keys, public immutable /media/*
  route, delete/replace; no public listing.
- Ops Worker (`workers/ops`): LiveVisitors Durable Object (WebSocket
  hibernation, distinct-browser dedupe, sweep alarm), RateLimiter DO
  (exact atomic fixed windows), email/SMS queue consumers with
  pluggable providers (Cloudflare Email send binding + generic HTTP +
  log-only); OPS service binding; SMS queue.
- Live-visitor presence UI (homepage badge, only real counts).
- Settings service per GLOBAL RULE 4: KV read-through cache + version
  purge on write; instant-live before/after proof; root-layout
  revalidate=60 kills build-time brand baking.
- Queue-backed email (react-email rendered, KV idempotency marker) and
  SMS (at-most-once via the order's timestamp column).
- Workers AI style finder fixed for the current chat-completion
  response shape (binding + REST + rule fallback all verified).
- Test suite 89 tests: order engine incl. concurrency races and tamper
  probes, auth, authorization boundaries, media validation, robots/
  sitemap, plus the ported M1 suites; D1-compatible SQLite mock
  implementing the documented batch() semantics.

### Removed
- The legacy hosted provider entirely: package dependency, client +
  generated types, repository implementation, env vars, docs heritage
  archive, media gallery provider toggle; secret-scanner patterns
  generalized to credential shapes. Case-insensitive grep for each
  retired provider name = 0 matches repo-wide.

## [0.1.0] — 2026-12-05 — M1 bootstrap

Imported the Meghro commerce engine and rebuilt it as JxShoes on a
100%-Cloudflare path. Deployed staging version
`24da80a2-ec41-4b87-aa01-068f9bb1dbe0`.

### Added
- JxShoes repository (branch `m1-bootstrap`): engine import with all
  Meghro credentials scrubbed before the first commit; Meghro data,
  brand assets and CI never imported.
- `src/lib/brand-defaults.ts` — settings-driven brand identity with a
  single fallback module (no business facts in code).
- Repository layer `src/server/repositories` + facades
  (`src/lib/{auth,admin-data,orders}.ts`): every UI/route data call
  behind provider interfaces so the G2 D1 port swaps backends without
  touching UI; unconfigured installs run with honest empty states.
- Provider-agnostic email transport (`MailTransport`) with clean 503s.
- Local release pipeline `npm run release` (lint → types → tests →
  build → secret scan → D1 export backup → migrations → deploy → smoke).
- vitest suite (27 tests), gitleaks pre-commit hook + secret scanner.
- Cloudflare staging: D1 `jxshoes-staging` (+migrations), R2, KV, Queue;
  `wrangler.jsonc` env blocks with fail-loud production placeholders;
  VAULT_ENCRYPTION_KEY secret; docs (deployment, ADRs 001-003, agent set).
- Placeholder brand assets (logo mark, favicon, OG, hero, catalog tiles).

### Changed
- Identity: all 183 meghro strings → settings/defaults-driven JxShoes;
  storage keys `jxshoes-*`; invoice naming `${brandName}-${order_number}`.
- next 15.5.28 → 15.5.29; @opennextjs/cloudflare → 1.20.20;
  `--dangerouslyUseUnsupportedNextVersion` removed (ADR-003).
- Test runner: bun/vitest hybrid → vitest only.

### Removed
- The managed preview/email provider entirely (dependency, error reporting, storage,
  cron secret); dead legacy tests; Meghro's MEGHRO100 promo, fake
  newsletter and all hardcoded contact facts.

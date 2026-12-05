# WORKLOG.md — JxShoes work history (newest first)

Format: date · task · work done · files · verification · next.

---

## 2026-12-05 — G2 complete — D1 engine port, all 9 tasks + final verification

- Task 9 (tests + removal): 89 tests passing — order engine (23: happy
  path, snapshot pricing, clamps, oversell rollback, guard cleanup,
  coupon math/caps/exhaustion, phone guards, cancel/restore, events
  with actors, RACES: 25 concurrent orders vs stock 10 → exactly 10
  succeed with unique numbers; single-use coupon redeemed once under
  concurrency), auth (19: PBKDF2, sessions/rotation/expiry/logout-all,
  lockout, TOTP, bootstrap-once, invites, cookies), authz (13: column
  policy, token extraction, CSRF markers, role matrix, robots/sitemap),
  media validation (6: sniffing, caps, content-hash keys) + the ported
  M1 suites (27). D1-compatible mock over real SQLite (better-sqlite3)
  implementing the documented batch() transaction semantics with
  numbered-parameter rewriting.
- Removed the legacy provider completely: package dep, integrations
  client + generated types, repository impl, factory branch, legacy
  auth/sms paths, env vars, heritage docs (ENGINE_SPEC/DISCOVERY/
  reference archive — retired to git history + the M1 bootstrap zip),
  media-gallery provider toggle (single R2 source), secret-scanner
  patterns generalized (credential-shape based). Repository types are
  now local definitions with identical shapes.
- Removal proof: `grep -ri` for the three retired provider names across
  src/ scripts/ workers/ README AGENTS docs d1 CHANGELOG = 0 matches.
- Final verification on staging: 41/41 lifecycle checks green via
  `node scripts/verify-order-lifecycle.ts`.

## 2026-12-05 — G2 Tasks 6-8 — ops Worker, live settings, AI fix

- Task 6: ops Worker (`workers/ops`) with LiveVisitors DO (WebSocket
  hibernation, distinct-browser dedupe via tags, hourly sweep alarm) and
  RateLimiter DO (exact atomic fixed windows, one instance per key);
  email + SMS queue consumers; OPS service binding + SMS_QUEUE producer
  on the main Worker; distributed limiter wired into login, orders,
  track-order, coupons, delivery-payment, style-finder, order-email,
  vault PIN (D1 fallback). Close-event recount bug fixed (the closing
  socket is still returned by getWebSockets during webSocketClose).
  Verified live: 3 clients see 1,2,3 → 2 → 1; public count 0 when empty;
  limiter counts 1,2,blocked exactly.
- Task 7: settings service (KV read-through + version purge on admin
  writes; instant-live before/after proof: 60→55→60 with no deploy);
  root layout revalidate=60 kills build-time brand baking; order-email
  enqueues rendered react-email to EMAIL_QUEUE with a KV idempotency
  marker (MAIL_TRANSPORT=queue); sms route enqueues to SMS_QUEUE and
  stamps confirmation_sms_sent_at at enqueue (at-most-once); release
  pipeline deploys the ops Worker before the main Worker.
- Task 8: Workers AI binding text extraction fixed — the binding now
  returns the OpenAI chat-completion shape (choices[0].message.content),
  not the legacy flat {response}; the stylist silently fell to rules
  before. Admin diagnostic route /api/admin/ai-check (tiny + full
  modes). Verified: style-finder answers from the model tier in Bangla
  with server-re-filtered picks.
- Cloudflare email option verified in current docs: the Email Service
  send binding (`send_email`, remote) needs a verified domain; staging
  (workers.dev) logs-only until the owner provides one — the consumer
  supports the binding + a generic HTTP provider.

## 2026-12-05 — G2 Tasks 1-5 — D1 money path, auth, authz, orders, media

- Task 1 (4607e7f): migration 0003 (STRICT tables: users, sessions,
  settings, catalog, orders, order_items, order_events, coupons,
  reviews, counters, batch_guards; money INTEGER BDT, JSON arrays,
  unixepoch) + 0004 (coupon_guards). D1 repository implementations for
  the whole engine surface; HTTP browser repositories with the same
  interfaces (X-JxShoes-Api CSRF marker); async factory (dynamic
  imports keep server-only modules out of client bundles — next/headers
  broke the client build until the D1 auth repo dropped it). D1
  batch()/conditional-update semantics verified in current docs and on
  real SQLite: an UPDATE matching zero rows does NOT fail a batch, so
  guard INSERTs (CHECK ok=1) convert failed conditions into statement
  failures → full rollback.
- Task 2 (f77a291): own auth — PBKDF2-SHA256 (per-user salt, 100k
  iterations, constant-time), hashed 256-bit session tokens, HttpOnly+
  Secure+SameSite cookies, idle 7d/absolute 30d, 12h rotation,
  logout-all, no public signup, one-time BOOTSTRAP_ADMIN_TOKEN
  bootstrap, admin invites (forced change), optional TOTP
  (AES-256-GCM at rest), login rate limit + optional Turnstile.
- Task 3 (f77a291): authorization matrix in src/server/auth/guard.ts —
  admin everything; moderator orders-only with the 0013 column policy;
  CSRF via custom header or Sec-Fetch-Site fetch metadata.
- Task 4 (bdc4d7d, c943a99): money path in ONE batch — per-item guards,
  conditional reservations (rows-changed re-verified), coupon guard +
  atomic redemption, counter bump + RETURNING, snapshot pricing,
  'placed' event with actor; cancel/restore with guarded re-reserve;
  precise 409 codes (insufficient_stock, coupon_usage_limit,
  order_number_conflict) via distinct guard-table CHECK expressions;
  track/delivery-payment routes with digest phone matching.
- Task 5 (75a55de): R2 media — admin multipart upload (MIME allowlist +
  magic-byte sniffing with positive signatures, 10/20MB caps),
  SHA-256 content-hash keys, public /media/<key> (immutable, ETag,
  404 unknown, no listing), delete/replace, media route response shapes
  preserved; magic-byte sniffer extracted to
  src/server/media/validation.ts (shared with tests).

## 2026-12-05 — M1 Task 7 + session close

- Agent documentation set completed: AGENTS.md (binding engine rules,
  carried from Meghro, port-safe), docs/agent/{TASKS,PROJECT_STATE,
  WORKLOG,OWNER_INPUTS}.md, docs/agent/MASTER_PROMPT.md (verbatim charter
  copy), ADR-001 (reuse engine), ADR-002 (Cloudflare-only), docs/README.md
  index, CHANGELOG.md.
- Decision: Meghro historical material lives read-only under
  `docs/reference/meghro/` (docs, CI yml, Postgres migrations, seed
  scripts) — it is the G2 port's source-of-truth reference, not active
  code.
- Verification: all gates re-run (lint/tsc/vitest/build) — green.

## 2026-12-05 — M1 Task 6 — supported Next/OpenNext pin

- Researched supported versions: opennext.js.org/cloudflare states "All
  minor and patch versions of Next.js 16 and the latest minor of Next.js
  15"; adapter 1.20.20 peer range `next >=15.5.29 <16 || >=16.4.5`.
- Upgraded next 15.5.28→15.5.29, @opennextjs/cloudflare ^1.20.12→^1.20.20,
  eslint-config-next ^16.4.2→15.5.29 (fixed a rules/framework mismatch);
  removed `--dangerouslyUseUnsupportedNextVersion` from build:worker.
- ADR-003 written (alternatives: keep flag, Next 16, vinext — all
  evaluated; Next-16/vinext deferred to G2).
- Verification: lint/tsc/27 tests/build all green with zero warnings;
  full `npm run release` redeploy — version `24da80a2-ec41-4b87-aa01-068f9bb1dbe0`,
  smoke 200/200/200. Commit `b8600fb`.

## 2026-12-05 — M1 Task 5 — Cloudflare staging + first deploy

- Created via wrangler (staging-first): D1 `jxshoes-staging`
  (79429df1-02d5-4234-ad82-52932549a40d), R2 `jxshoes-staging`, KV
  `CONFIG_CACHE` (42e534b62c694d81aded9f6b885fba15), Queue
  `jxshoes-staging-emails`. Applied D1 migrations 0001_init + 0002_vault.
- `wrangler.jsonc` rewritten: staging/production env blocks, isolated
  bindings, compat date 2026-12-01, runtime `NEXT_PUBLIC_SITE_URL` var;
  production ids are intentional placeholders (fail-loud guard); DO
  migrations deferred until the class exists.
- `VAULT_ENCRYPTION_KEY` generated and set via `wrangler secret put`
  (never printed/committed).
- Fixed release script: D1 backup step uses `wrangler d1 export`
  (bookmark subcommand absent in wrangler 4.151; charter allows either),
  migrations need `--env` to resolve env-scoped bindings.
- **Deployed:** https://jxshoes-staging.standby-app.workers.dev —
  full `npm run release` green; smoke: / 200 ("JxShoes — Online Shoe
  Store in Bangladesh"), robots.txt 200, /api/public/settings 200 JSON
  (empty D1 brand row — honest). Version `f364cbd1-5779-42c2-96ca-7bca691b3b79`.
  docs/deployment.md written (setup/env/release/rollback). Commit `eec0f89`.

## 2026-12-05 — M1 Task 4 — release pipeline + tests + hooks

- `scripts/release.ts` (`npm run release`): preflight → eslint → tsc →
  vitest → OpenNext build → secret scan → D1 backup (export) → D1
  migrations → wrangler deploy (env-aware) → smoke test with retries.
  Fails loudly, prints backup path + deployed URL + version id.
  `--env production`, `--skip-deploy`, `--url`, `--skip-backup` flags.
- Test suite: vitest 5.1.2 installed; dead tests removed
  (app-routing → tanstack-router/routeTree remnants; signup-policy →
  VITE env hitting a live backend; sitemap → dead imports);
  vault-crypto converted bun:test→vitest. 27/27 green.
- Hooks: `.githooks/pre-commit` (gitleaks when present, else
  `scripts/secret-scan.mjs --staged`), `scripts/setup-hooks.mjs` wired
  via npm prepare; `backups/` gitignored.
- Verified: `npm run release -- --skip-deploy` all gates green; commit
  itself passed the hook. Commit `6c8bcc8`.

## 2026-12-05 — M1 Task 3 — repository layer (G2 swap point)

- `src/server/repositories/`: types.ts (full domain contract incl. the
  money path), the hosted-provider impls, unconfigured.ts null-object set,
  index.ts factory (env-driven).
- Facades: `src/lib/auth.ts` (+ shared `requireAdminRoute` used by ALL
  admin API routes), `src/lib/admin-data.ts`, `src/lib/orders.ts`;
  store/catalog/pdp.server/settings.server/sitemap-products rewired.
- Rewired every consumer: storefront (checkout/pay/track-order),
  providers/auth/admin layouts, sitemap+robots, all API routes, and 14
  admin pages/components (via two parallel subagents; reviewed + fixed
  type errors: Json shape alignment, coupon/review patch narrowing,
  users repo enrichment).
- Verification: grep outside the provider = type-only leftovers
  fixed; tsc/lint/build green. Commits `a787a5f`, `0640f28`.

## 2026-12-05 — M1 Task 2 — managed preview/email provider removal

- Deleted the managed preview/email dep + its error-reporting module
  (was never imported — dead), `previewAuthStorage.ts`, `cron-auth.ts`.
- `send-email.ts` rewritten: `MailTransport` interface,
  NotConfiguredTransport (→ MailNotConfiguredError → route answers clean
  503, mirroring the SMS route) + dev `log` transport. Provider decision
  pending owner input (OWNER_INPUTS).
- Verification: grep for the provider name = 0 across src/package/lock; tsc, lint,
  build green. Commit `6ed03ec`.

## 2026-12-05 — M1 Task 1 — rebrand to JxShoes

- Renames: package/lockfile/worker name, storage keys
  (jxshoes-cart/cookie_consent/pay-phone/vault_unlock_token), logo paths.
- `src/lib/brand-defaults.ts`: single source of brand fallbacks
  (DEFAULT_BRAND_NAME/TAGLINE, siteUrl(), logo/OG fallbacks; empty
  contact/social defaults). Root layout, robots, sitemap, product page
  JSON-LD/metadata, invoices (`${brandName}-${order_number}`), admin
  surfaces, email template all settings/defaults-driven.
- Removed Meghro's real facts everywhere: hotline, WhatsApp, Dhanmondi
  address, business hours, meghro@gmail.com, @meghro.bd, MEGHRO100 promo
  block + fake newsletter, "Wear The Calm". Homepage apparel claims →
  honest shoe-store copy; placeholder assets generated (PIL).
- README/.env.example rewritten; Meghro docs+drizzle+CI archived to
  `docs/reference/meghro/`.
- Verification: `grep -ri meghro src/` → 1 allowed historical comment;
  tsc/lint/build green. Bulk rebrand executed by a subagent under strict
  rules, then residual contact-fact cleanup by hand. Commit `b58c1a1`.

## 2026-12-05 — M1 bootstrap — engine import

- Extracted `meghro-main (1).zip`; imported engine into the jxshoes repo
  (branch `m1-bootstrap` from main/LICENSE) excluding build artifacts,
  node_modules, .github, drizzle, provider config, seed scripts, brand
  assets. Scrubbed BEFORE the first commit: hardcoded provider URL/anon
  key (client.ts), wrangler vars/routes/D1 id, gitleaks JWT allowlist.
- Carried `docs/agent/{DISCOVERY,ENGINE_SPEC}.md` as the port contract.
- Discovery was completed in the prior read-only session (coverage ledger
  in DISCOVERY.md; verification runs: bun install/lint/tsc/build PASS,
  27 tests pass / 3 dead-fail). Commit `6bd0fb9`.

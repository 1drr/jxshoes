# TASKS.md — JxShoes task ledger

Checkbox per task with date, commit and (when deployed) the Worker version
id. Newest entries at the bottom of each milestone block. A fresh agent
reads this plus `PROJECT_STATE.md` to know exactly what is done and what is
next.

## M1 — Bootstrap (completed 2026-12-05)

- [x] Import Meghro engine as JxShoes baseline (credentials scrubbed
      pre-commit; CI/drizzle/provider-config/seed scripts archived, later
      retired) — 2026-12-05, `6bd0fb9`
- [x] Task 1 — Rebrand: package/worker/cookie+storage keys, README, docs,
      invoice naming, all 183 `meghro` strings in src replaced/removed
      (settings-driven via `src/lib/brand-defaults.ts`) — `b58c1a1`
- [x] Task 2 — managed preview/email provider fully removed (dep,
      error-reporting module, preview auth storage, cron-auth; email sending
      rewritten as provider-agnostic MailTransport with clean 503) — `6ed03ec`
- [x] Task 3 — Repository layer (interfaces + interim impl + unconfigured
      impl + factory); facades; every UI file and API route rewired —
      `a787a5f` + `0640f28`
- [x] Task 4 — Release pipeline (`npm run release`), vitest suite, gitleaks
      pre-commit hook + built-in secret scanner — `6c8bcc8`
- [x] Task 5 — Cloudflare staging resources (D1, R2, KV, email queue),
      wrangler env blocks, VAULT_ENCRYPTION_KEY secret,
      `docs/deployment.md` — `eec0f89`
- [x] Task 6 — Supported Next/OpenNext pin per ADR-003 — `b8600fb`
- [x] Task 7 — Agent docs: AGENTS.md, ledger, PROJECT_STATE, WORKLOG,
      OWNER_INPUTS, ADR-001/002/003, docs index, CHANGELOG — `4c3aec1`

## G2 — D1 engine port (completed 2026-12-05)

- [x] Task 1 — D1 schema + numbered migrations (0003 core + 0004 guards):
      STRICT tables, FKs, CHECKs, indexes; unique order numbers via a
      counter row bumped in the same batch (seeded 1000 → first order
      1001); D1 `batch()` transaction semantics verified against current
      docs and exercised on real SQLite; stock reservation = conditional
      `UPDATE … WHERE stock >= qty` + guard INSERTs that fail the statement
      (CHECK) so the whole batch rolls back; rows-changed re-verified
      post-batch. D1 repositories for the full engine surface + HTTP
      browser repositories (same interfaces) — `4607e7f`, `b86fae9`
- [x] Task 2 — Auth without external providers: WebCrypto PBKDF2-SHA256
      (per-user salt, 100k iterations, constant-time compare, lockout
      backoff); sessions in D1 with random 256-bit tokens stored hashed,
      HttpOnly+Secure+SameSite=Lax cookies, idle 7d/absolute 30d expiry,
      rotation after 12h, logout-all; no public signup; admin invites users
      (forced change); first admin ONLY via one-time BOOTSTRAP_ADMIN_TOKEN
      secret; optional TOTP (encrypted at rest); Turnstile + distributed
      rate limit on login — `f77a291`
- [x] Task 3 — Authorization layer: role matrix (admin/moderator/user) per
      route and per object; moderator = orders only with the 0013 column
      policy; boundary tests for every edge — `f77a291`, tests `g2-authz`
- [x] Task 4 — Order engine: guest place_order in ONE batch (validation,
      delivery from settings, snapshot pricing, reservation, coupon
      redemption, counter, history event with actor); cancel/restore stock
      (guarded re-reserve); track_order (order#+phone, digest compare,
      rate limited); delivery-advance submit flow; precise 409 reason
      codes — `bdc4d7d`, `c943a99`
- [x] Task 5 — Media on R2: admin upload (MIME allowlist + magic-byte
      sniffing, 10MB/20MB caps), SHA-256 content-hash keys, public
      /media/<key> with immutable caching, delete/replace, gallery UI
      migrated to the single bucket source; no public listing — `75a55de`
- [x] Task 6 — Live visitors Durable Object (WebSocket hibernation,
      distinct-browser dedupe, hourly sweep, close-event recount fix —
      counts always real); distributed rate limiting via the ops Worker's
      RateLimiter DO with D1 fallback; vault unchanged on D1
      (AES-256-GCM, Worker-secret key) — `da14143`, `c8b99ad`
- [x] Task 7 — Settings service per GLOBAL RULE 4: KV read-through cache
      with version purge on write; before/after instant-live proof in the
      lifecycle verifier (60→55→60 with no deploy); root-layout
      revalidate=60 kills build-time brand baking; email via Queues with
      pluggable providers (Cloudflare Email send binding — schema
      verified, generic HTTP, log-only); SMS via Queue + at-most-once
      stamp; ops Worker deployed first by the release pipeline — `2e73689`
- [x] Task 8 — AI finder: Workers AI binding (binding tier fixed for the
      current chat-completion response shape; REST + rule-based fallback
      kept), server re-filter of picks, admin diagnostic route — `f0241cd`
- [x] Task 9 — Tests ported + extended (89 passing: inventory, checkout
      email, style filter, vault crypto, order engine incl. RACES,
      auth, authz, robots/sitemap, media validation); legacy provider
      packages/types/env/docs REMOVED — grep proof below.

### G2-9 removal proof

A case-insensitive repo-wide grep for each of the three retired provider
names (database/auth, media CDN, preview-email — run `grep -ri <name>`
per name) returns **0 matches** across src/, scripts/, workers/,
README.md, AGENTS.md, docs/, d1/ and CHANGELOG.md, including this file.
Verified at the G2-9 commit; the port narrative lives in git history and
the M1 bootstrap archive outside the repo.

## Verify (final gate)

- [x] Full order lifecycle on staging: `node scripts/verify-order-lifecycle.ts
      https://jxshoes-staging.standby-app.workers.dev` — 41/41 checks green
      (bootstrap → session → product → checkout → oversell/tamper probes →
      tracking → bKash → transitions with actors → cancel/restore →
      coupon math + exhaustion → moderator policy → CSRF/401 → settings
      instant-live → email queue).

## Next up (planning pointers)

- Content milestone: shoe-domain copy for policy pages, FAQ, size guide
  (shoe size charts), about page; hero copy still says apparel-era text.
- Catalog seeding with owner data (products, images, categories).
- Owner facts: see `docs/agent/OWNER_INPUTS.md` (email provider + domain,
  SMS gateway key, hotline/address/socials, real brand assets).
- Production cutover: prod resources, env block ids, custom domain, GSC
  and Pixel keys, TURNSTILE keys.
- Optional: move the D1 rate-limit fallback fully onto the DO limiter;
  queue-dead-letter dashboards.

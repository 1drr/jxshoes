# PROJECT_STATE.md — where JxShoes stands right now

Updated after every task (see `WORKLOG.md` for history). A fresh agent
reads this + `TASKS.md` + `AGENTS.md` and can continue without memory.

## Done (M1 bootstrap + G2 engine port complete)

- **Repo:** `github.com/1drr/jxshoes`, branch `m1-bootstrap`. Engine
  ported from Meghro as scrubbed commits; the original credentials/data
  never entered git history.
- **100% Cloudflare engine (G2):** the money path runs on D1 in atomic
  `batch()` transactions with guard-statement rollback (stock, coupons,
  order-number counter); own session auth (PBKDF2 + hashed 256-bit
  tokens + HttpOnly cookies + rotation + TOTP + Turnstile-ready);
  explicit per-route/per-object authorization matrix; media on R2 with
  content-hash immutable /media URLs; live visitors + distributed rate
  limiting through the ops Worker's Durable Objects; email/SMS via
  Queues with pluggable providers; Workers AI style finder (binding
  fixed for the current response shape) with server re-filter and
  rule-based fallback; settings served live (KV version purge, proof in
  the lifecycle verifier).
- **Two Workers:** main (OpenNext, `jxshoes-staging`) + ops
  (`jxshoes-staging-ops`: WebSocket presence, DO rate limiter, email/SMS
  queue consumers, Cloudflare Email send binding). The release pipeline
  deploys ops first (service-binding target).
- **Repository layer:** all data access behind
  `src/server/repositories` (D1 server implementation + HTTP browser
  implementation + unconfigured null-object set). UI imports only the
  facades. The legacy provider baseline is DELETED (G2-9): packages,
  types, env vars, docs — grep proof in TASKS.md.
- **Tests:** 89 passing (order engine incl. concurrency races and tamper
  probes, auth, authorization boundaries, media validation, vault,
  style filter, inventory, checkout email, robots/sitemap).
- **Deployed (staging):** https://jxshoes-staging.standby-app.workers.dev
  + https://jxshoes-staging-ops.standby-app.workers.dev
- **Cloudflare resources (staging):** D1 `jxshoes-staging`
  (migrations 0001–0004 applied), R2 `jxshoes-staging`, KV
  `CONFIG_CACHE`, Queues `jxshoes-staging-emails` +
  `jxshoes-staging-sms` (consumers on ops). Secrets: VAULT_ENCRYPTION_KEY,
  BOOTSTRAP_ADMIN_TOKEN, OPS_INTERNAL_TOKEN.
- **Release pipeline:** `npm run release` — lint, typecheck, tests,
  worker build, secret scan, D1 export backup, migrations, ops deploy,
  main deploy, smoke. `node scripts/verify-order-lifecycle.ts <url>`
  drives the full money path end-to-end (41 checks).
- **First admin on staging:** bootstrapped via the one-time token
  (`owner@jxshoes.test`, staging verification account — change or remove
  before production cutover).

## Current behavior on staging (honest state)

- Storefront renders with brand defaults; catalog is EMPTY until the
  owner seeds products (admin panel → Products) — empty states show,
  never fabricated data.
- Auth works end-to-end (sign in, sessions, invites, TOTP enrollment);
  the first-run bootstrap endpoint is now closed on staging.
- Full order lifecycle verified green: guest checkout, coupons, bKash
  submit, status transitions with actors, cancel/restore, tracking,
  moderator boundaries, oversell/tamper rejection.
- Email/SMS: routes guard + enqueue correctly; NOTHING is delivered on
  staging (no email provider/domain, no SMS gateway key configured) —
  the ops consumer logs honestly. Live-visitor badge renders only with
  real presence counts.
- AI style finder answers from the Workers AI binding (Bangla reasons)
  with the deterministic fallback intact.

## Not done / known gaps (ranked)

1. **Content milestone** — policy pages, FAQ, size guide and hero copy
   still carry apparel-era/generic text; size-chart columns are
   apparel-shaped (shoe sizing needs the owner's chart).
2. **Catalog seeding** — no products/categories/reviews data yet
   (owner-provided; never invented).
3. **Owner facts missing** (email provider + sending domain, SMS gateway
   key, hotline/address/socials, brand assets) — see `OWNER_INPUTS.md`;
   nothing is invented in their place.
4. **Production cutover** — prod env blocks hold placeholder ids;
   custom domain, GSC/Pixel/Turnstile keys pending.
5. Optional hardening: DO rate limiter everywhere (D1 fallback remains),
   dead-letter visibility for queues.

## Stop-the-world notes

- Never commit credentials (gitleaks hook + scanner guard commits).
- Never deploy with an unsupported Next version flag (ADR-003).
- Never place orders/send messages to real people without owner
  approval; staging accounts are test-only.

## Next agent's first moves

1. Read `AGENTS.md` (binding rules) and this file.
2. Pick the next task from TASKS.md "Next up" (content milestone or
   owner-input collection before production).
3. Loop per the charter: gates → commit → push → `npm run release` →
   smoke → optionally `scripts/verify-order-lifecycle.ts` → docs → next.

# ADR-002: 100% Cloudflare stack — no external DB/auth/media/CI services

- **Status:** Accepted (2026-12-05)
- **Context:** Project inception — JxShoes M1; binding owner constraint
- **Deciders:** Owner (project charter), agent implementation

## Context

The owner's charter mandates JxShoes runs **entirely on Cloudflare** with
deployment independent of GitHub. The imported Meghro engine was a hybrid:
a hosted Postgres/RLS/Auth/Storage/Realtime provider for the money path,
a media CDN for images, a CI service for deploys, and a managed
preview/email provider in
tooling.

Cloudflare's Workers platform covers every capability the engine needs —
the question is how each hosted/external mechanism is replaced without
weakening the engine's guarantees.

## Decision

| Engine mechanism (Meghro) | JxShoes replacement |
| --- | --- |
| Hosted Postgres + RLS + SECURITY DEFINER RPCs (source engine) | **D1** with all money/auth logic in Worker code inside atomic `D1 batch()` transactions; per-route authorization via the shared `requireAdminRoute` guard + per-object checks (no RLS — tests prove each protected action) |
| Hosted provider Auth | Own session auth on D1 (`users`/`sessions`), PBKDF2 hashes, HttpOnly+Secure+SameSite cookies, rotation; Turnstile on login (G2) |
| Hosted realtime presence (source engine) | **Durable Object** presence (G2; migration ships with the class) |
| Hosted storage (private bucket + signed URLs) | **R2** bucket + presigned or routed object access (G2) |
| CDN uploads (source engine) | R2 via the admin media route (same caps: image 10MB / video 20MB) |
| Managed preview email (source engine) | **Queues** producer/consumer with a provider adapter — provider decision pending owner input (Cloudflare Email Sending vs external SMTP/API) |
| bulksmsbd.net SMS | unchanged (BD gateway; owner key via `wrangler secret`) |
| In-memory rate limiters | Durable Object counters / KV (G2) |
| GitHub Actions deploy | **local `npm run release`** (lint → tsc → tests → build → secret scan → D1 backup → migrate → deploy → smoke); gitleaks pre-commit hook; git push is backup only |

Environment isolation: D1/R2/KV/Queues are created **per environment**
(`jxshoes-staging` today; `jxshoes-prod` at cutover), bound through
wrangler env blocks; secrets only via `wrangler secret put`. Every
Cloudflare feature, limit and price point used must be verified against
developers.cloudflare.com before adoption (charter rule; the DO/queue work
in G2 re-verifies limits).

## Alternatives considered

- **Keep the hybrid (external DB + CF)** — rejected: violates the charter's
  100%-Cloudflare constraint and doubles vendors/cost.
- **Hyperdrive to external Postgres** — rejected: adds a second provider
  to operate; D1 is sufficient at this scale and keeps the money path
  transactional in one place.
- **CI service (GitHub Actions/GitLab)** — rejected: the charter requires
  deploy independence from GitHub; local script with loud gates replaces it.

## Consequences

- (+) One vendor, one bill, one auth model to audit; bindings instead of
  credentials for most resources.
- (+) Server-authoritative model is preserved 1:1 (batch transactions
  replace RPC transactions; the repository layer keeps UI unchanged).
- (−) RLS-by-default becomes discipline-by-tests: every protected action
  needs an explicit authz test (tracked in the G2 task list).
- (−) Email/SMS outbound needs an external decision (email provider choice
  pending owner input; SMS gateway stays bulksmsbd.net).
- (−) DO and queue consumers ship with their milestones, not at bootstrap —
  until then, presence is absent and email order copy 503s cleanly.

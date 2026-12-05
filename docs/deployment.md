# Deployment — JxShoes

100% Cloudflare deployment driven from the local machine via
`npm run release`. There is **no CI/CD service**: the source engine's
workflow files were deliberately not imported; git push is backup only
and never triggers a deploy.

## Stack topology

| Concern | Cloudflare product | Binding |
| --- | --- | --- |
| Worker + static assets | Workers + Static Assets (OpenNext) | `ASSETS` |
| Engine database (catalog, orders, auth, settings, vault) | D1 | `DB` |
| Media storage | R2 (content-hash keys, immutable /media) | `BUCKET` |
| Config cache (live settings, email idempotency) | KV | `CONFIG_CACHE` |
| Email/SMS jobs | Queues (producers) | `EMAIL_QUEUE`, `SMS_QUEUE` |
| Style finder AI | Workers AI | `AI` |
| Ops Worker (presence, rate limiting, queue consumers) | Workers | `OPS` (service binding) |

A second Worker — `jxshoes-<env>-ops`, config in `workers/ops/wrangler.jsonc`
— carries what OpenNext cannot expose from the Next.js app: the
LiveVisitors and RateLimiter Durable Objects (WebSocket hibernation
presence, exact fixed-window limiting) and the email/SMS queue consumers
with pluggable providers (Cloudflare Email send binding + generic HTTP;
log-only when unconfigured). The release pipeline deploys it BEFORE the
main Worker because the main Worker binds to it (`OPS` service binding +
`OPS_INTERNAL_TOKEN` shared secret on both).

## Environments

Two wrangler env blocks in `wrangler.jsonc` keep data fully isolated:

| | staging | production |
| --- | --- | --- |
| Main Worker | `jxshoes-staging` | `jxshoes` |
| Ops Worker | `jxshoes-staging-ops` | `jxshoes-ops` |
| URL | https://jxshoes-staging.standby-app.workers.dev | TBD at cutover |
| D1 | `jxshoes-staging` (79429df1-02d5-4234-ad82-52932549a40d) | `jxshoes-prod` (created at cutover) |
| R2 | `jxshoes-staging` | `jxshoes-prod` |
| KV | `CONFIG_CACHE` (42e534b62c694d81aded9f6b885fba15) | TBD |
| Queues | `jxshoes-staging-emails`, `jxshoes-staging-sms` | `jxshoes-prod-emails`, `jxshoes-prod-sms` |

The production env block intentionally holds placeholder resource ids: an
accidental `wrangler deploy --env production` fails loudly instead of
shipping a half-bound worker. Production resources are created at the
cutover milestone (`wrangler d1 create jxshoes-prod`, `wrangler r2 bucket
create jxshoes-prod`, `wrangler kv namespace create CONFIG_CACHE`,
`wrangler queues create jxshoes-prod-emails`), then the ids are filled in.

## Prerequisites (once per machine)

1. Node 24+ and npm.
2. Cloudflare credentials in your shell (never in files):
   ```bash
   export CLOUDFLARE_API_TOKEN=<token>      # Workers/D1/R2/KV/Queues edit rights
   export CLOUDFLARE_ACCOUNT_ID=cdc389e5af8a95cce852f76b6629259d
   ```
3. `npm install` (also wires the git pre-commit secret hook).
4. Optional but recommended: install [gitleaks](https://github.com/gitleaks/gitleaks)
   for the full secret-scanning rule set (the built-in fallback scanner covers
   the high-signal patterns otherwise).

## Secrets

Worker secrets are set with `wrangler secret put --env <env>` — never in
`wrangler.jsonc`, never in git:

```bash
openssl rand -base64 32 | wrangler secret put VAULT_ENCRYPTION_KEY --env staging
wrangler secret put SMS_API_KEY --env staging        # when the BD gateway key is provided
wrangler secret put SMS_SENDER_ID --env staging
```

Current staging state: `VAULT_ENCRYPTION_KEY` is set (generated at bootstrap;
the owner may rotate it — rotation invalidates stored vault secrets).
`SMS_*` pending owner input (SMS routes answer a clean 503 until then).
Email sending is provider-less by design until the owner picks a provider
(see `docs/agent/OWNER_INPUTS.md`); the order-email route answers 503.

## Releasing

```bash
npm run release                       # staging (default)
npm run release -- --env production   # production (fails until cutover ids exist)
npm run release -- --skip-deploy      # local checks only: lint, tsc, tests, build, secret scan
npm run release -- --url URL          # smoke-test an explicit URL
```

The pipeline (any failure aborts before the next step, exit ≠ 0):

1. **Preflight** — CF credentials present.
2. **Lint** — `eslint`.
3. **Typecheck** — `tsc --noEmit`.
4. **Tests** — `vitest run`.
5. **Build** — `opennextjs-cloudflare build` → `.open-next/worker.js`.
6. **Secret scan** — gitleaks (or the built-in scanner over tracked files).
7. **D1 backup** — `wrangler d1 export <db> --remote --output backups/<db>-<timestamp>.sql`
   (a portable restore point; a Time Travel bookmark is also attempted when
   the installed wrangler supports it). Migration refuses to run without a
   backup unless `--skip-backup` is passed explicitly.
8. **D1 migrations** — `wrangler d1 migrations apply <db> --remote --env <env>`
   (idempotent; tracked in D1's `d1_migrations` table).
9. **Deploy** — `wrangler deploy --env <env>`; the deployed URL is parsed
   from the output.
10. **Smoke test** — `GET /` → 200, `GET /robots.txt` → 200,
    `GET /api/public/settings` → 200 JSON, each retried 3×.

The summary prints the backup file, deployed URL and version id — record
them (they are also in `docs/agent/WORKLOG.md`).

## Rollback

Two independent layers; roll back code first, data only if the release
migrated the schema:

### 1. Worker (instant, per environment)

```bash
npx wrangler rollback jxshoes-staging            # previous deployment
npx wrangler deployments list --env staging      # audit what's live
```

Static assets roll back with the worker version (OpenNext uploads assets
per deploy). If wrangler's rollback is unavailable, re-run the release from
the previous git tag — deploys are immutable versions.

### 2. D1 (database)

- **Time Travel** (last 30 days, point-in-time): find the pre-migration
  timestamp in the release summary/worklog, then
  ```bash
  npx wrangler d1 time-travel info jxshoes-staging
  npx wrangler d1 time-travel restore jxshoes-staging --timestamp <ms-before-the-bad-migration>
  ```
- **File export** (portable, survives beyond 30 days):
  ```bash
  npx wrangler d1 execute jxshoes-staging --remote --env staging --file backups/<db>-<timestamp>.sql
  ```
  Restores the exported SQL snapshot. `backups/` is gitignored on purpose.

Verify after any rollback: `npm run release -- --skip-deploy`, then smoke
the URL (`curl -s https://jxshoes-staging.standby-app.workers.dev/api/public/settings`).

## Local development

```bash
npm run dev          # next dev with CF bindings proxied (initOpenNextCloudflareForDev)
```

`.env.local` (gitignored) holds local values — see `.env.example`. With no
backend configured the app runs with honest empty states and the
unconfigured repository set.

## Durable Objects note

DO migrations are intentionally absent from `wrangler.jsonc` until the
first DO class ships (live-visitors milestone): wrangler validates that a
migrated DO class exists in the worker entry, so declaring it early breaks
every deploy. The DO migration block will be added together with the
class export in the same change.

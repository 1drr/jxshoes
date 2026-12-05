# JxShoes

**Bangladeshi online shoe store** — rebuilt on a 100% Cloudflare stack from the
battle-tested Meghro e-commerce engine. Server-authoritative commerce (prices,
inventory, delivery, discounts and roles are computed in the Worker, never
trusted from the client), fully settings-driven storefront, and local-script
deploys that do not depend on GitHub.

- **Status:** M1 bootstrap — engine imported, rebranded, dependency-cleaned.
  Catalog/auth providers are interim (see [Architecture](docs/agent/ENGINE_SPEC.md)).
- **License:** AGPL-3.0 (see `LICENSE`).

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, React 19) |
| Worker runtime | Cloudflare Workers via OpenNext Cloudflare (`@opennextjs/cloudflare`) |
| Database | Cloudflare D1 (ops: settings, vault, rate limits) — full D1 port is the G2 milestone |
| Media | Cloudflare R2 (content-addressed, immutable /media URLs) |
| Config cache | Cloudflare KV |
| AI | Workers AI (style finder) |
| Auth/data | Own D1 sessions (PBKDF2 + HttpOnly cookies) behind `src/server/repositories` |
| Styling | Tailwind CSS v4 + shadcn/ui primitives |

## Quick start

```bash
npm install
cp .env.example .env.local   # deploy-time values only; runtime secrets use wrangler
npm run dev                  # http://localhost:3000
```

Verification (same gates the release script runs):

```bash
npm run lint        # eslint
npx tsc --noEmit    # strict typecheck
npm test            # vitest unit tests
npm run build:worker # OpenNext Cloudflare bundle (.open-next/worker.js)
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next dev server with Cloudflare bindings proxied locally |
| `npm run lint` | ESLint over the repo |
| `npx tsc --noEmit` | Strict TypeScript check |
| `npm test` | Unit tests (vitest) |
| `npm run build` | Plain Next build |
| `npm run build:worker` | OpenNext Cloudflare worker bundle |
| `npm run release` | Full release: lint → types → tests → build → D1 backup → migrate → deploy → smoke test. Fails loudly on any step. See [docs/deployment.md](docs/deployment.md) |

## Repository structure

```
src/
  app/                 # Next.js App Router pages (storefront, admin, API routes)
  components/          # ui/ (shadcn primitives), store/, admin/ components
  server/repositories/ # data provider interfaces (D1 server + HTTP browser impls)
  server/auth/         # PBKDF2 passwords, sessions, TOTP, route guards
  lib/                 # domain logic: catalog, cart, settings, vault, email, AI
  test/                # vitest unit tests
d1/migrations/         # D1 schema (ops store: settings, vault, rate limits)
scripts/               # release.ts and operational scripts
docs/
  agent/               # TASKS, PROJECT_STATE, WORKLOG, OWNER_INPUTS, ENGINE_SPEC
  adr/                 # architecture decision records
  reference/meghro/    # archived source-engine docs (read-only reference)
  deployment.md        # environments, release, rollback
```

## Configuration

Everything customer-visible is **settings-driven** (admin panel → D1
`store_settings` → `/api/public/settings`): brand name, logo, favicon, OG
image, hero media, contact channels, socials, delivery fees, bKash number,
Meta Pixel, GSC verification, invoice signature. Code-level fallbacks live in
one module: `src/lib/brand-defaults.ts`. No brand facts are hard-coded.

## Documentation map

1. `docs/agent/PROJECT_STATE.md` — current state, stopping point, next steps
2. `docs/agent/TASKS.md` — milestone/task checklist with dates and commits
3. `docs/agent/ENGINE_SPEC.md` — behavioral contract of the engine (G2 port spec)
4. `docs/agent/OWNER_INPUTS.md` — facts waiting on the store owner
5. `docs/deployment.md` — environments, release, rollback
6. `docs/adr/` — decision records

## Contributing / agents

Read `AGENTS.md` first — it contains the binding business rules for order
placement, inventory, payments and privacy. Commits follow Conventional
Commits; deploys go through `npm run release` (no CI/CD service).

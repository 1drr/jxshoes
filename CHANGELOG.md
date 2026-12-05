# Changelog

All notable changes to JxShoes. Format per Keep a Changelog; dates are
UTC+6 (Asia/Dhaka). Deploy version ids refer to the staging Worker
(https://jxshoes-staging.standby-app.workers.dev).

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
- Lovable entirely (dependency, error reporting, preview auth storage,
  cron secret); dead legacy tests; Meghro's MEGHRO100 promo, fake
  newsletter and all hardcoded contact facts.

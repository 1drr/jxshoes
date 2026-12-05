# ADR-001: Reuse the Meghro engine instead of building from scratch

- **Status:** Accepted (2026-12-05, superseded the implicit bootstrap decision)
- **Context:** Project inception — JxShoes M1
- **Deciders:** Owner (project charter), agent implementation

## Context

JxShoes (Bangladeshi online shoe store, 100% Cloudflare) needs a
full-featured commerce engine: storefront, PDPs with SEO, cart, checkout
with server-authoritative pricing, inventory reservation, manual bKash
delivery-fee payments, order tracking, coupons, reviews moderation,
courier/payment vault, admin console, settings-driven branding, and AI
style finder.

The owner already owns a production-proven engine with exactly this
feature set: **Meghro** (Bangladeshi apparel store; Next.js + hosted Postgres/auth +
Cloudflare + Workers AI). Its engine behavior was extracted into a
behavioral contract (`docs/agent/ENGINE_SPEC.md`) covering the data model,
the SECURITY DEFINER money path, RLS matrix, triggers, limits, and SEO
surfaces — the work of building the store is done and battle-tested.

Options:

1. **Reuse the Meghro engine** — import the code, rebrand, then port the
   backend to Cloudflare (G2).
2. **Build from scratch on D1/Workers** — clean codebase, but ~all of the
   commerce logic, admin console and SEO surfaces would be re-written and
   re-debugged from zero.

## Decision

Reuse the Meghro engine as the JxShoes baseline (option 1), under these
rules:

- **What carries over:** all engine capability — pages, components, domain
  logic, business rules (AGENTS.md), limits, tests, and the ops D1 schema
  (settings/vault).
- **What never carries over:** Meghro's business data, credentials, domains,
  contact facts, brand assets, demo catalog, and its commit history
  (imported as a single scrubbed commit; original history not copied).
- **What is replaced:** identity (brand → JxShoes, settings-driven),
  infrastructure (→ Cloudflare-only per ADR-002), and deployment
  (GitHub Actions → local `npm run release`).
- The legacy hosted data path survived only **interim**, behind the repository
  layer (`src/server/repositories`), so the G2 D1 port swaps providers
  without touching UI.
- The behavioral contract for the port is `docs/agent/ENGINE_SPEC.md`;
  Meghro's original docs and Postgres migrations are archived read-only
  under `docs/reference/meghro/` as the port's source-of-truth references.

## Consequences

- (+) Weeks of proven commerce logic, admin tooling and SEO for the price
  of a rebrand + backend port.
- (+) The RLS/trigger business rules are already documented as an
  implementable server-side contract (the port does not depend on
  archaeology).
- (−) Residual risk of domain mismatch (apparel-specific copy, size
  charts, category seeds) — tracked as the content/catalog milestone.
- (−) Interim complexity: two data providers (repository layer) until G2
  lands.
- (−) AGPL-3.0 follows the engine code (the repo's existing license);
  Meghro's separate deployment remains an independent AGPL instance — no
  coupling beyond the shared code origin.

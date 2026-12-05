# Documentation index

Reading order for a fresh agent or contributor:

1. **[`AGENTS.md`](../AGENTS.md)** — binding engine + project rules. Read first.
2. **[`agent/MASTER_PROMPT.md`](agent/MASTER_PROMPT.md)** — the operating charter (verbatim copy).
3. **[`agent/PROJECT_STATE.md`](agent/PROJECT_STATE.md)** — where the project stands, gaps, next moves.
4. **[`agent/TASKS.md`](agent/TASKS.md)** — task ledger with dates, commits, deploy ids.
5. **[`agent/OWNER_INPUTS.md`](agent/OWNER_INPUTS.md)** — facts waiting on the store owner.
6. **[`deployment.md`](deployment.md)** — environments, release, rollback.
7. **[`agent/ENGINE_SPEC.md`](agent/ENGINE_SPEC.md)** — the behavioral contract of the commerce engine; the G2 port spec.
8. **[`agent/DISCOVERY.md`](agent/DISCOVERY.md)** — the original read-only discovery ledger (source-engine audit).
9. **ADR index** — [`adr/`](adr/):
   - [ADR-001: reuse the Meghro engine](adr/ADR-001-reuse-meghro-engine.md)
   - [ADR-002: 100% Cloudflare stack](adr/ADR-002-cloudflare-only.md)
   - [ADR-003: supported Next/OpenNext pinning](adr/ADR-003-next-opennext-versioning.md)

Historical reference (read-only, describes the source engine, not JxShoes):
[`reference/meghro/`](reference/meghro/) — Meghro's docs, CI workflows,
Postgres migrations and seed scripts, kept as the port's source material.

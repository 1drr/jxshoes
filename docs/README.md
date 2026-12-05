# Documentation index

Reading order for a fresh agent or contributor:

1. **[`AGENTS.md`](../AGENTS.md)** — binding engine + project rules. Read first.
2. **[`agent/PROJECT_STATE.md`](agent/PROJECT_STATE.md)** — where the project stands, gaps, next moves.
3. **[`agent/TASKS.md`](agent/TASKS.md)** — task ledger with dates, commits, deploy ids.
4. **[`agent/OWNER_INPUTS.md`](agent/OWNER_INPUTS.md)** — facts waiting on the store owner.
5. **[`deployment.md`](deployment.md)** — environments, release, rollback, ops Worker.
6. **ADR index** — [`adr/`](adr/):
   - [ADR-001: reuse the source engine](adr/ADR-001-reuse-meghro-engine.md)
   - [ADR-002: 100% Cloudflare stack](adr/ADR-002-cloudflare-only.md)
   - [ADR-003: supported Next/OpenNext pinning](adr/ADR-003-next-opennext-versioning.md)
   - [ADR-004: G2 D1 money path](adr/ADR-004-g2-d1-moneypath.md)

The G2 port spec (ENGINE_SPEC) and the original discovery ledger were
working documents for the port; both retired at G2 completion — git
history and the M1 bootstrap archive (outside the repo) preserve them.
The engine's behavioral contract now lives in the code, the test suite
(89 tests) and ADR-004.

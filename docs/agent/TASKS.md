# TASKS.md — JxShoes task ledger

Checkbox per task with date, commit and (when deployed) the Worker version
id. Newest entries at the bottom of each milestone block. A fresh agent
reads this plus `PROJECT_STATE.md` to know exactly what is done and what is
next.

## M1 — Bootstrap (this session)

- [x] Import Meghro engine as JxShoes baseline (credentials scrubbed pre-commit; CI/drizzle/supabase-config/seed scripts archived to `docs/reference/meghro/`) — 2026-12-05, `6bd0fb9`
- [x] Task 1 — Rebrand: package/worker/cookie+storage keys, README, docs, invoice naming, Pixel-adjacent strings, all 183 `meghro` strings in src replaced/removed (settings-driven via `src/lib/brand-defaults.ts`); Meghro's real contact facts, MEGHRO100 promo, fake newsletter and "Wear The Calm" removed; placeholder brand assets generated — 2026-12-05, `b58c1a1`
- [x] Task 2 — Lovable fully removed (`@lovable.dev/email-js` dep, error-reporting module, preview auth storage, cron-auth; email sending rewritten as provider-agnostic MailTransport with clean 503) — 2026-12-05, `6ed03ec`
- [x] Task 3 — Repository layer: `src/server/repositories` (interfaces + Supabase impl + unconfigured impl + factory); facades `src/lib/{auth,admin-data,orders}.ts`; every UI file and API route rewired — no direct Supabase imports outside the provider — 2026-12-05, `a787a5f` + `0640f28`
- [x] Task 4 — Release pipeline: `scripts/release.ts` (`npm run release`), vitest suite (27 passing; dead legacy tests removed), gitleaks pre-commit hook + built-in secret scanner — 2026-12-05, `6c8bcc8`
- [x] Task 5 — Cloudflare staging resources (D1 `jxshoes-staging` + migrations applied, R2 `jxshoes-staging`, KV `CONFIG_CACHE`, Queue `jxshoes-staging-emails`), `wrangler.jsonc` env blocks, VAULT_ENCRYPTION_KEY secret set, `docs/deployment.md`; **deployed** https://jxshoes-staging.standby-app.workers.dev (version `f364cbd1…`) — 2026-12-05, `eec0f89`
- [x] Task 6 — Supported Next/OpenNext pin per ADR-003 (next 15.5.29, adapter 1.20.20, flag removed); redeployed (version `24da80a2…`) — 2026-12-05, `b8600fb`
- [x] Task 7 — Agent docs: AGENTS.md (binding rules), this ledger, PROJECT_STATE, WORKLOG, OWNER_INPUTS, MASTER_PROMPT, ADR-001/ADR-002 (+ADR-003 from Task 6), docs index, CHANGELOG — 2026-12-05, see current commit

## Next up (planning pointers — details live in the charter milestones)

- [ ] G2: D1 money-path port behind the repository layer (order placement
      in one `batch()`, stock reservation, coupon redemption, per-action
      authz tests) — spec: `docs/agent/ENGINE_SPEC.md` §16
- [ ] G2: session auth (D1 users/sessions, PBKDF2, HttpOnly cookies,
      Turnstile) replacing Supabase Auth; first-admin setup token
- [ ] G2: media → R2 (admin upload route, public object routes)
- [ ] G2: dynamic settings everywhere (per-request rendering; kill the
      build-time brand baking on prerendered routes — ENGINE_SPEC §17.1)
- [ ] Queue consumer + email provider decision (needs owner input)
- [ ] Durable Object: live visitors + distributed rate limits
- [ ] Content milestone: shoe-domain copy for policy pages, FAQ, size
      guide (shoe size charts), about page; catalog seeding with owner data
- [ ] Production cutover: create prod resources, fill env block ids,
      custom domain decision, GSC/Pixel keys

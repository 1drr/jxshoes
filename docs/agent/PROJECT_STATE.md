# PROJECT_STATE.md — where JxShoes stands right now

Updated after every task (see `WORKLOG.md` for history). A fresh agent
reads this + `TASKS.md` + `AGENTS.md` and can continue without memory.

## Done (M1 bootstrap complete)

- **Repo:** `github.com/1drr/jxshoes`, branch `m1-bootstrap` (main holds
  only the LICENSE). Engine imported from Meghro as a single scrubbed
  commit; Meghro credentials/data never entered git history.
- **Rebranded:** 100% JxShoes identity, settings-driven via
  `src/lib/brand-defaults.ts` + D1 `store_settings`. No Meghro strings in
  src (one historical comment in the supabase client header), no Meghro
  contact facts, placeholder brand assets in `public/brand` + `public/images`.
- **Dependency-clean:** Lovable gone; vitest test runner (27 tests green);
  dead legacy tests removed; gitleaks pre-commit hook active.
- **Repository layer:** all data access behind
  `src/server/repositories` (types → G2 contract; Supabase impl =
  engine baseline; unconfigured null-object impl). UI/routes import only
  the facades: `src/lib/{auth,admin-data,orders,store,catalog}.ts`.
- **Deployed (staging):** https://jxshoes-staging.standby-app.workers.dev
  — version `24da80a2-ec41-4b87-aa01-068f9bb1dbe0` (next 15.5.29 +
  @opennextjs/cloudflare 1.20.20, supported range, no dangerous flag).
- **Cloudflare resources (staging):** D1 `jxshoes-staging`
  (79429df1-02d5-4234-ad82-52932549a40d, migrations 0001+0002 applied),
  R2 `jxshoes-staging`, KV `CONFIG_CACHE` (42e534b62c694d81aded9f6b885fba15),
  Queue `jxshoes-staging-emails` (producer binding only).
  Secret set: `VAULT_ENCRYPTION_KEY` (generated; owner may rotate).
- **Release pipeline:** `npm run release` (full gates incl. D1 export
  backup, migrations, deploy, smoke) — verified end-to-end twice.

## Current behavior on staging (honest interim state)

- Storefront renders with brand defaults; catalog is EMPTY (no Supabase
  configured, no seed data) — empty states show, never fabricated data.
- `/api/public/settings` serves the D1 brand row (all fields empty until
  the owner fills them in the admin panel).
- Auth sign-in answers a clean "no backend configured" message; admin
  pages show empty lists (client-side dev preview shows a demo identity).
- Order email → 503 `email_not_configured` (no provider yet);
  SMS → 503 "SMS not set up yet" (no gateway key).
- Vault routes work (D1 + secret configured) but have no stored secrets.

## Not done / known gaps (ranked)

1. **G2 D1 port** — the entire money path still runs on Supabase RPCs
   behind the repository layer; unconfigured today, so checkout cannot
   place orders until G2 lands (or Supabase env is provided interim).
2. **Build-time brand baking** on prerendered routes (ENGINE_SPEC §17.1)
   — settings changes need a redeploy to appear on static pages; fix is
   the dynamic-config milestone.
3. **Content is apparel-flavored in places** — FAQ/size-guide/about/
   policy pages still carry genericized or apparel-era copy pending the
   shoe-domain content milestone; size chart columns are apparel-shaped.
4. **Owner facts missing** (hotline, address, email, socials, bKash
   number, brand assets, email provider, SMS key, domain) —
   see `OWNER_INPUTS.md`; nothing is invented in their place.
5. Queue consumer, Durable Objects, Turnstile — deliberately deferred
   (documented in ADR-002 / deployment.md).

## Stop-the-world notes

- Never commit Meghro's data or credentials (gitleaks hook + scanner
  guard commits; history is clean by construction).
- Never deploy with `--dangerouslyUseUnsupportedNextVersion` (ADR-003).
- Production env block holds placeholder ids — deploys to `production`
  fail until the cutover milestone fills them in.

## Next agent's first moves

1. Read `AGENTS.md` (binding rules) and this file.
2. Pick the next milestone task from `TASKS.md` "Next up" (G2 money path
   first per the charter's port map).
3. Work in the `m1-bootstrap` branch (or a successor branch off it);
   loop per the charter: gates → commit → push → `npm run release` →
   smoke → docs → next task.

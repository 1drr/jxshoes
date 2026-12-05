# AGENTS.md — JxShoes binding rules

Entry point for any agent (human or AI) working on this repository.
Read this file first, then `docs/agent/PROJECT_STATE.md` for where the
project stands, and `docs/agent/MASTER_PROMPT.md` for the operating
charter. Business rules below are **binding**; they were carried over from
the source engine and remain the behavioral contract during the
Cloudflare-only port (G2).

## Engine business rules (binding)

1. **Guest checkout is server-authoritative.** Order placement, pricing
   (item price = `coalesce(sale_price, price)`), delivery fee, discount
   computation, stock reservation and coupon redemption happen in ONE
   transaction on the server (today: the `place_order_with_email` RPC;
   after G2: one D1 `batch()`). Never insert orders from the client and
   never trust client-computed totals.
2. **Order email** is saved transactionally with the order; the
   order-email flow re-verifies order number + phone, only within 30
   minutes of placement, and is idempotent per order.
3. **Admin access** is role-checked server-side (`has_role` today; the
   shared `requireAdminRoute` guard after G2). The first account bootstrap
   moves from "first signup becomes admin" to a seeded one-time setup token
   in G2.
4. **Product media** lives in private storage with admin-only upload
   (today the interim Supabase bucket; R2 after G2) — same caps: image
   ≤10MB, video ≤20MB (mp4/webm/mov).
5. **Cart** is client-side localStorage (`jxshoes-cart`) until checkout;
   quantity clamps 1–20, ≤50 lines.
6. **Order tracking** uses order number + matching phone digits only —
   never expose order rows or other customers' data publicly.
7. **Inventory** is reserved transactionally at order time and restored on
   cancellation; per-product `low_stock_threshold` drives alerts.
8. **Public shopper counts** (live visitors) come from real presence data,
   deduplicated per browser — never fabricated numbers. (Interim: absent
   until the Durable Object lands; the homepage shows honest aggregates
   from real reviews only.)
9. **AI style finder** runs server-side; the server re-filters AI picks
   against active, in-stock, in-size, in-budget products so the model can
   never surface invented or ineligible items.
10. **Manual bKash delivery-fee payments:** customers submit a sender
    number through a narrow, order+phone-verified flow; admins verify;
    the confirmation SMS is sent at most once per order.
11. **Sitemap** derives from route-level decisions, excludes the
    authenticated subtree, and uses paginated session-free public reads —
    private data never enters search discovery.
12. **Settings are private by default.** Shoppers get a whitelisted subset
    (19 public fields) via the public settings API; `bkash_number` is
    exposed only after order+phone verification; `invoice_signature_url`
    is admin-only. New settings columns stay private until explicitly
    whitelisted.
13. **Categories** are publicly visible only when they contain an active
    product (admins see all).
14. **Reviews** shown publicly are approved only; aggregate stats are real
    counts/averages — never fabricated.
15. **Coupons** redeem atomically with an over-redemption guard
    (`used_count < usage_limit`) inside the order transaction; codes are
    3–30 chars `[A-Z0-9_-]`, stored upper-case.

## Project rules (charter-distilled)

- **Cloudflare-only** (ADR-002): Supabase/Cloudinary/Lovable/GitHub-Actions
  dependencies are forbidden in the final state. The interim Supabase
  provider lives behind `src/server/repositories` and is deleted in G2 —
  UI and routes must never import `@/integrations/supabase/*` directly.
- **Settings-driven identity:** no brand/contact/pricing facts in code;
  every customer-visible value flows from D1 `store_settings` →
  `/api/public/settings`, with fallbacks only in
  `src/lib/brand-defaults.ts`. Never commit real business facts
  (numbers, emails, addresses, socials).
- **Deployment independence:** releases go through `npm run release`
  (see `docs/deployment.md`). Never add CI-service workflows, never commit
  secrets (gitleaks hook blocks commits), never deploy with the dangerous
  Next flag (ADR-003).
- **No fabricated content:** no invented reviews, stats, testimonials,
  awards, customers or stock claims. Missing owner facts are tracked in
  `docs/agent/OWNER_INPUTS.md` — ask, don't invent.
- **Conventional Commits**; docs (`TASKS.md`, `PROJECT_STATE.md`,
  `WORKLOG.md`) updated in the same change as the code.
- **Standing authorization** (from the owner, JxShoes resources only):
  commits, pushes to the backup remote, D1 migrations after a verified
  backup, and staging/workers.dev deploys may proceed autonomously once
  gates pass. Always ask before: deleting data, destructive/irreversible
  commands, custom-domain/DNS changes, production cutover, spending money,
  contacting real people, or touching resources outside JxShoes.

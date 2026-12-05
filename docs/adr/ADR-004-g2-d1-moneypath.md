# ADR-004: G2 D1 money path — schema mapping, batch transactions, own auth

Status: accepted (2026-12-05) · Scope: G2 engine port (ENGINE_SPEC §16/§17)

## Context

The engine's business logic lived in Postgres SECURITY DEFINER RPCs, RLS
policies and triggers of the source engine's hosted Postgres. The charter
forbids external providers: the entire engine must run on Cloudflare D1
behind the repository
layer, with UI contracts unchanged.

## Decisions

### 1. Type mapping (Postgres → SQLite)

| Postgres | D1 (SQLite STRICT) | Domain layer |
|---|---|---|
| `numeric(10,2)` money | `INTEGER` (whole BDT taka) | `number`, 2-dp formatting client-side |
| `text[]` (sizes/colors/images) | `TEXT` holding JSON arrays | `string[]` via row mappers |
| `timestamptz` | `INTEGER` unixepoch seconds | ISO strings (stable contract) |
| `uuid` PKs | `TEXT` (app-generated `crypto.randomUUID()`) | `string` |
| `bool` | `INTEGER` 0/1 + `CHECK` | `boolean` via row mappers |
| `jsonb` size charts | `TEXT` JSON | `Json` |

**Money as INTEGER**: BDT retail prices are whole taka; integers remove
floating-point drift in totals/coupon math. Percent coupons round with
`Math.round` exactly like the engine's `round(subtotal×value/100)`.
Migration 0003 enforces `CHECK (price >= 0)` etc., mirroring the engine's
`validate_product_inventory` trigger.

### 2. Transaction semantics (verified in current D1 docs)

D1 `batch()` runs statements **in order inside one SQLite transaction and
commits them together; if a statement fails, nothing takes effect**. SQL
`BEGIN`/`COMMIT` are rejected. A conditional `UPDATE` matching **zero rows
still succeeds** and does NOT roll back the batch ("Conditional atomic
updates" guidance) — so guards are needed.

### 3. Stock reservation: guard INSERTs + conditional UPDATE

The Postgres trigger raised on insufficient stock, rolling the order back.
D1 equivalent (per item, inside the one `placeOrder` batch):

```sql
-- 1. Guard: FAILS the statement (CHECK ok=1) when the product is
--    missing, inactive, or stock < qty → D1 rolls back the whole batch.
INSERT INTO batch_guards (ok)
VALUES (COALESCE((SELECT CASE WHEN active = 1 AND stock >= ?2
                             THEN 1 ELSE 0 END
                  FROM products WHERE id = ?1), 0));
-- 2. Conditional reservation (rows-changed checked post-batch too).
UPDATE products SET stock = stock - ?2
 WHERE id = ?1 AND active = 1 AND stock >= ?2;
```

`batch_guards` rows are deleted at the end of each guarded batch; a failed
batch rolls back so nothing persists. `meta.changes` of every reservation
UPDATE is re-verified after the batch (defense in depth; D1 serializes
write transactions per database so guard+UPDATE cannot interleave with a
concurrent writer). Coupon redemption uses the same guard pattern
(`used_count < usage_limit` + expiry), making over-redemption impossible.

Verified against real SQLite via `wrangler d1 execute --local` before
merge: insufficient/missing products fail the batch; the happy path
reserves stock and yields sequential order numbers.

### 4. Unique order numbers: counter row in the same batch

`counters('orders')` is seeded at 1000 (first order 1001, matching the
engine's sequence). The batch bumps the counter, then the order INSERT
reads `(SELECT value FROM counters …)` — same transaction, so concurrent
orders serialize on that row; `UNIQUE(order_number)` is the backstop.

### 5. Own auth (no external provider)

- Passwords: **WebCrypto PBKDF2-SHA256**, per-user 16-byte random salt,
  100,000 iterations (≈ the vault PIN cost, measured inside the Workers
  CPU budget), stored per-user so future retunes migrate transparently;
  constant-time hex comparison; 5-failure lockout with doubling backoff.
- Sessions: 256-bit random tokens; **only SHA-256 hashes stored** in D1.
  Cookie `jxshoes_session`: HttpOnly + Secure + SameSite=Lax. Idle expiry
  7 days (sliding), absolute 30 days; **rotation** after 12h of session
  life (same lineage family, old row deleted, fresh cookie applied by
  route handlers; server components never rotate). **logout-all** deletes
  every session of the user.
- **No public signup.** First admin is created ONLY via the one-time
  `BOOTSTRAP_ADMIN_TOKEN` Worker secret (constant-time compare); the
  endpoint is permanently closed once any user exists — never
  first-signup-wins. Further members are invited by an admin (temp
  password + forced change via `must_change_password`).
- **TOTP** optional per account (RFC 6238, SHA-1, 30s step, ±1 drift);
  secrets encrypted at rest with AES-256-GCM under `VAULT_ENCRYPTION_KEY`
  (same envelope as the vault).
- Login route: D1 fixed-window rate limit (10/5min/IP) + optional
  Cloudflare **Turnstile** (`TURNSTILE_SECRET_KEY`; site key via the
  `TURNSTILE_SITE_KEY` var, surfaced through /api/public/settings).
- Bearer tokens remain accepted (cookie-first, Bearer fallback) so the
  release smoke tests and existing tooling keep working; the raw session
  token is never returned by the session API (HttpOnly is the primary
  credential).

### 6. Authorization: explicit route guards replace RLS

`src/server/auth/guard.ts` holds the permission matrix (ENGINE_SPEC §4):
admin = everything; moderator = orders surface only, with the column
policy from migration 0013 (`status, payment_status, payment_sender,
note`); user = no admin access. Every admin route calls one guard
helper; boundary tests pin each edge. CSRF: `X-JxShoes-Api` header or
`Sec-Fetch-Site: same-origin` (Fetch Metadata) on state-changing routes
+ SameSite cookies.

### 7. Client-side repositories over HTTP

Browsers cannot reach D1; the source engine's anon client is replaced by
`src/server/repositories/http/*` — same interfaces, implemented against
internal API routes (`/api/store/*`, `/api/orders`, `/api/admin/*`,
`/api/auth/*`). The factory picks: browser → HTTP; server+D1 → D1.
`accessToken` stays null in client sessions; admin pages authenticate
with the cookie (routes accept cookie or Bearer).

### 8. Known trade-offs (accepted)

- **Snapshot pricing**: item prices are read immediately before the
  batch and snapshotted into `order_items` (engine read inside the PG
  transaction). An admin price change racing a checkout within that
  sub-second window prices the order at the pre-read value; stock and
  coupon integrity remain fully transactional.
- **Rate limiter fails open** on D1 errors (availability over lockout);
  the G2-6 Durable Object limiter removes this failure mode.
- Local `next dev` uses the miniflare D1 binding
  (`initOpenNextCloudflareForDev`), already wired in M1.

## Consequences

- The engine's invariants (no oversell, no over-redemption, sequential
  order numbers, cancel/restore, per-object authz) hold on D1 and are
  covered by the G2 test suite (batch semantics, races, tampering).
- The legacy provider baseline was deleted in G2-9 (packages, types, env
  vars, docs): a case-insensitive grep for each retired provider name
  returns zero matches across the repo; history preserves the port
  narrative.

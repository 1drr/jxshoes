-- 0003_g2_core.sql — G2 money-path port (ENGINE_SPEC §16).
--
-- Scope: the ENTIRE engine moves onto D1 (owner constraint: Cloudflare-only).
-- Table set mirrors the Postgres contract (ENGINE_SPEC §1) with SQLite
-- mappings decided in ADR-004:
--   money      → INTEGER (whole BDT taka; 2-dp formatting stays client-side)
--   text[]     → TEXT holding JSON arrays (app-level parse/serialize)
--   timestamptz→ INTEGER unixepoch seconds (domain layer exposes ISO strings)
--   uuid PK    → TEXT uuid v4 generated in app code
--   booleans   → INTEGER 0/1 with CHECK
-- All tables STRICT; FKs enforced by D1; CHECKs replicate the Postgres
-- trigger invariants (stock >= 0, rating 1..5, quantity 1..20, ...).
--
-- Order numbers come from the `counters` row (seeded 1000 → first order
-- 1001, matching the engine's sequence start). The counter bump happens
-- INSIDE the place-order batch() so concurrent orders serialize on that row.
--
-- `batch_guards` implements conditional-atomic writes inside batch():
-- D1 rolls a batch back only when a STATEMENT fails; a conditional UPDATE
-- that matches zero rows still succeeds (verified in current D1 docs —
-- "Conditional atomic updates"). Guard INSERTs convert a failed condition
-- into a CHECK-constraint failure so the whole batch rolls back:
--   INSERT INTO batch_guards (ok) VALUES (
--     COALESCE((SELECT CASE WHEN <cond> THEN 1 ELSE 0 END ...), 0));
-- Rows are deleted at the end of each guarded batch; a rolled-back batch
-- leaves nothing behind. Doc: docs/adr/ADR-004-g2-d1-moneypath.md.

-- ── Order-number counter (unique order numbers, bumped in the same batch) ──
CREATE TABLE counters (
  name TEXT PRIMARY KEY,
  value INTEGER NOT NULL CHECK (value >= 0)
) STRICT;
INSERT INTO counters (name, value) VALUES ('orders', 1000);

-- ── Guard table for conditional atomic writes (see header) ────────────────
CREATE TABLE batch_guards (
  ok INTEGER NOT NULL CHECK (ok = 1)
) STRICT;

-- ── Team accounts (replaces Supabase Auth; no public signup) ──────────────
-- Passwords: PBKDF2-SHA256 (WebCrypto), per-user random salt, tuned
-- iterations (docs/adr/ADR-004). Login rate-limited + Turnstile-able.
-- First admin is bootstrapped via a one-time secret (never first-signup).
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,                 -- stored lower/trim
  full_name TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,                -- hex(32B) PBKDF2 output
  password_salt TEXT NOT NULL,                -- hex(16B) per-user salt
  password_iterations INTEGER NOT NULL CHECK (password_iterations >= 10000),
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'moderator', 'user')),
  must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
  -- TOTP (RFC 6238) optional per admin; secret at rest = base64(iv(12B) ||
  -- ciphertext || tag(16B)) AES-256-GCM keyed by VAULT_ENCRYPTION_KEY.
  totp_enabled INTEGER NOT NULL DEFAULT 0 CHECK (totp_enabled IN (0, 1)),
  totp_secret TEXT,
  failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  locked_until INTEGER,                       -- unixepoch; backoff lockout
  invite_accepted INTEGER NOT NULL DEFAULT 1 CHECK (invite_accepted IN (0, 1)),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  last_sign_in_at INTEGER
) STRICT;

-- ── Sessions (random 256-bit tokens, stored hashed) ───────────────────────
-- token_hash = hex(SHA-256(token)). Cookie: HttpOnly + Secure + SameSite.
-- idle/absolute expiry, rotation lineage via `family`, logout-all by user.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family TEXT NOT NULL,                       -- rotation lineage root
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  last_seen_at INTEGER NOT NULL DEFAULT (unixepoch()),
  idle_expires_at INTEGER NOT NULL,
  absolute_expires_at INTEGER NOT NULL,
  rotated_from TEXT,
  ip_hash TEXT                                -- hex(SHA-256(ip + salt)), audit
) STRICT;
CREATE INDEX idx_sessions_user ON sessions (user_id);
CREATE INDEX idx_sessions_idle_expiry ON sessions (idle_expires_at);

-- ── Money/logistics settings (brand fields stay in store_settings, 0001) ──
CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  delivery_inside_dhaka INTEGER NOT NULL DEFAULT 60 CHECK (delivery_inside_dhaka >= 0),
  delivery_outside_dhaka INTEGER NOT NULL DEFAULT 120 CHECK (delivery_outside_dhaka >= 0),
  bkash_number TEXT NOT NULL DEFAULT '',      -- exposed ONLY after order#+phone match
  meta_pixel_id TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
INSERT INTO settings (id) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM settings WHERE id = 1);

-- ── Catalog ────────────────────────────────────────────────────────────────
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  size_chart TEXT,                            -- JSON {rows:[{size,chest,length,shoulder,sleeve}]}
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
CREATE INDEX idx_categories_sort ON categories (sort_order);

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  sale_price INTEGER CHECK (sale_price IS NULL OR sale_price >= 0),
  sizes TEXT NOT NULL DEFAULT '[]',           -- JSON string[]
  colors TEXT NOT NULL DEFAULT '[]',
  images TEXT NOT NULL DEFAULT '[]',
  stock INTEGER NOT NULL DEFAULT 100 CHECK (stock >= 0),
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  low_stock_threshold INTEGER NOT NULL DEFAULT 10 CHECK (low_stock_threshold >= 0),
  size_chart TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
CREATE INDEX idx_products_active_created ON products (active, created_at DESC);
CREATE INDEX idx_products_category ON products (category_id);

-- Multi-category membership (primary ∪ junction, ENGINE_SPEC §1.1).
CREATE TABLE product_categories (
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (product_id, category_id)
) STRICT;

-- ── Orders (money path) ────────────────────────────────────────────────────
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  order_number INTEGER NOT NULL UNIQUE,       -- from counters, same batch
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  area TEXT NOT NULL,
  inside_dhaka INTEGER NOT NULL CHECK (inside_dhaka IN (0, 1)),
  note TEXT,
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  delivery_charge INTEGER NOT NULL CHECK (delivery_charge >= 0),
  discount_amount INTEGER NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  coupon_code TEXT NOT NULL DEFAULT '',
  total INTEGER NOT NULL CHECK (total >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'submitted', 'verified')),
  payment_sender TEXT,
  payment_submitted_at INTEGER,
  confirmation_sms_sent_at INTEGER,           -- idempotency: SMS at most once
  customer_email TEXT,                        -- validated app-side (regex)
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
CREATE INDEX idx_orders_created ON orders (created_at DESC);
CREATE INDEX idx_orders_status ON orders (status);
CREATE INDEX idx_orders_phone ON orders (phone);

-- Snapshots: product_name + unit_price frozen at order time.
CREATE TABLE order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  size TEXT,                                  -- left 10 chars, app-side
  color TEXT,                                 -- left 30 chars, app-side
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 20)
) STRICT;
CREATE INDEX idx_order_items_order ON order_items (order_id);
CREATE INDEX idx_order_items_product ON order_items (product_id);

-- Status/payment history with actor (ENGINE_SPEC §1.1 order_events).
CREATE TABLE order_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  action TEXT NOT NULL,                       -- 'placed' | 'status:<s>' | 'payment:<s>'
  actor_email TEXT,                           -- 'customer' for public flows
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
CREATE INDEX idx_order_events_order ON order_events (order_id, created_at DESC);

-- ── Coupons (ENGINE_SPEC §1.1; codes 3–30 [A-Z0-9_-], stored upper) ───────
CREATE TABLE coupons (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('percent', 'fixed')),
  value INTEGER NOT NULL CHECK (value > 0),
  min_subtotal INTEGER NOT NULL DEFAULT 0 CHECK (min_subtotal >= 0),
  max_discount INTEGER CHECK (max_discount IS NULL OR max_discount > 0),
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  expires_at INTEGER,                         -- unixepoch
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (type <> 'percent' OR value <= 100)
) STRICT;

-- ── Reviews (public = approved only; honest aggregates) ───────────────────
CREATE TABLE reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  author_name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1)),
  approved INTEGER NOT NULL DEFAULT 1 CHECK (approved IN (0, 1)),
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
CREATE INDEX idx_reviews_product_created ON reviews (product_id, created_at DESC);
CREATE INDEX idx_reviews_approved_created ON reviews (approved, created_at DESC);

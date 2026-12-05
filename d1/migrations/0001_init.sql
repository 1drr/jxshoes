-- 0001_init.sql — MEGHRO ops store (Cloudflare D1 "meghro-ops")
-- Scope rule (see docs/IMPLEMENTATION-PLAN.md → Platform data split):
--   D1 holds NON-MONEY, display/ops data only.
--   (G2 note: the money path now ALSO lives in D1 — migration 0003+; this
--   header documents the original split at import time.)
-- Timestamps are unix epoch seconds; D1 runs modern SQLite (unixepoch() supported).

-- ── Brand, media & customer-care settings (mirrors the engine's brand columns) ──
-- Single row (id = 1), written only by the admin API after the admin-role guard.
-- invoice_signature_url is stored here but NEVER served through the public merge.
CREATE TABLE IF NOT EXISTS store_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT '',
  tagline TEXT NOT NULL DEFAULT '',
  hotline_phone TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  shop_address TEXT NOT NULL DEFAULT '',
  business_hours TEXT NOT NULL DEFAULT '',
  whatsapp_number TEXT NOT NULL DEFAULT '',
  facebook_username TEXT NOT NULL DEFAULT '',
  instagram_username TEXT NOT NULL DEFAULT '',
  tiktok_username TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  favicon_url TEXT NOT NULL DEFAULT '',
  default_og_url TEXT NOT NULL DEFAULT '',
  hero_media_url TEXT NOT NULL DEFAULT '',
  -- '' = unset (fallback image), 'image' = image/gif, 'video' = muted looping video
  hero_media_type TEXT NOT NULL DEFAULT '' CHECK (hero_media_type IN ('', 'image', 'video')),
  invoice_signature_url TEXT NOT NULL DEFAULT '',
  gsc_verification TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

INSERT INTO store_settings (id) SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM store_settings WHERE id = 1);

-- ── AI style-finder rate limiting (Phase 5) ──
-- Fixed-window counter per key (e.g. "style-finder:<ip-hash>"). Rows are
-- cleaned up lazily by deleting expired windows on write.
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_expires ON rate_limits (expires_at);

-- ── AI style-finder session log (Phase 5) ──
-- Anonymous operational telemetry: which tier answered (binding/rest/rules),
-- what the model picked (after the server-side re-filter), and latency.
CREATE TABLE IF NOT EXISTS style_finder_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  answers TEXT NOT NULL DEFAULT '{}',  -- JSON: wizard answers
  picks TEXT NOT NULL DEFAULT '[]',    -- JSON: final product ids shown
  source TEXT NOT NULL DEFAULT '',     -- binding | rest | rules
  latency_ms INTEGER NOT NULL DEFAULT 0,
  session_hash TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_style_sessions_created ON style_finder_sessions (created_at);

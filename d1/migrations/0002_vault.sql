-- 0002_vault.sql — encrypted credentials vault for payment gateways & couriers.
-- Scope rule: vault rows hold ADMIN-SIDE integration credentials only. The
-- storefront checkout flow never reads these tables (bKash env-var runtime
-- config is untouched); consumption by gateway/courier API clients comes later.
-- value_enc layout: base64(iv(12B) || ciphertext || tag(16B)), AES-256-GCM,
-- keyed by the VAULT_ENCRYPTION_KEY Worker secret (never stored here).

-- One row per (scope, field). Examples:
--   scope = 'payment:bkash_direct'  field = 'appSecret'
--   scope = 'courier:steadfast'     field = 'apiKey'
CREATE TABLE IF NOT EXISTS vault_secrets (
  scope TEXT NOT NULL,            -- e.g. 'payment:bkash_direct' | 'courier:steadfast'
  field TEXT NOT NULL,            -- e.g. 'appKey' | 'appSecret' | 'mode' | 'autoDispatch'
  value_enc TEXT NOT NULL,        -- base64(iv || ciphertext || tag), AES-256-GCM
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (scope, field)
);

-- Vault control metadata. Keys used today: 'pin_hash' | 'pin_salt'
-- (PBKDF2-SHA256 / 100k iterations; the master PIN itself is never stored).
CREATE TABLE IF NOT EXISTS vault_meta (
  key TEXT PRIMARY KEY,           -- 'pin_hash' | 'pin_salt'
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

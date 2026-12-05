-- 0009_settings_brand.sql
-- MEGHRO v2 — Phase 1.1: brand, media & customer-care settings columns + expanded public RPC.
-- Adds 17 settings columns (all text, default '') and widens public_store_settings()
-- to serve the shopper-safe subset. invoice_signature_url intentionally stays OUT of the
-- public RPC (signature asset should not be publicly enumerable); admin reads it via the
-- admin-only settings row read.
-- Patterns preserved from 0000 (settings singleton id=1, admin RLS) and 0008
-- (SECURITY DEFINER + fixed search_path + REVOKE/GRANT EXECUTE).

ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS brand_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tagline text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS hotline_phone text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contact_email text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shop_address text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS business_hours text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS whatsapp_number text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS facebook_username text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS instagram_username text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tiktok_username text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS logo_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS favicon_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS default_og_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS hero_media_url text NOT NULL DEFAULT '',
  -- '' = unset (fallback image), 'image' = image/gif, 'video' = muted looping video
  ADD COLUMN IF NOT EXISTS hero_media_type text NOT NULL DEFAULT '' CHECK (hero_media_type IN ('', 'image', 'video')),
  ADD COLUMN IF NOT EXISTS invoice_signature_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS gsc_verification text NOT NULL DEFAULT '';

-- The 0008 RPC returns a different row type; Postgres cannot CREATE OR REPLACE
-- across a row-type change, so drop the legacy signature first (idempotent re-runs).
DROP FUNCTION IF EXISTS public.public_store_settings();

CREATE OR REPLACE FUNCTION public.public_store_settings()
RETURNS TABLE(
  delivery_inside_dhaka numeric,
  delivery_outside_dhaka numeric,
  meta_pixel_id text,
  brand_name text,
  tagline text,
  hotline_phone text,
  contact_email text,
  shop_address text,
  business_hours text,
  whatsapp_number text,
  facebook_username text,
  instagram_username text,
  tiktok_username text,
  logo_url text,
  favicon_url text,
  default_og_url text,
  hero_media_url text,
  hero_media_type text,
  gsc_verification text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT
  s.delivery_inside_dhaka, s.delivery_outside_dhaka, s.meta_pixel_id,
  s.brand_name, s.tagline, s.hotline_phone, s.contact_email, s.shop_address,
  s.business_hours, s.whatsapp_number,
  s.facebook_username, s.instagram_username, s.tiktok_username,
  s.logo_url, s.favicon_url, s.default_og_url, s.hero_media_url, s.hero_media_type,
  s.gsc_verification
FROM public.settings s WHERE s.id = 1 $$;

REVOKE EXECUTE ON FUNCTION public.public_store_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_store_settings() TO anon, authenticated, service_role;

-- 0014_review_moderation.sql
-- MEGHRO v2 — Phase 4.2: review moderation.
-- Admins can hide (approved = false) or delete bad reviews from the new
-- /admin/reviews console. Hidden rows stay in the table (recoverable) but
-- vanish from the storefront because the read policy filters on approved.
-- Patterns preserved from 0010 (reviews table/policies) and 0011 (stats RPC).

-- 1) Approved flag — every seeded review stays live by default.
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS approved boolean NOT NULL DEFAULT true;

-- 2) Read policy: anon/authenticated only see approved rows; admins still see
--    everything so the moderation console can browse hidden reviews.
--    ("admin write reviews" FOR ALL from 0010 is untouched — it already lets
--    admins INSERT/UPDATE/DELETE, including flipping approved.)
DROP POLICY IF EXISTS "public read reviews" ON public.reviews;
CREATE POLICY "public read reviews" ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (approved OR public.has_role(auth.uid(), 'admin'));

-- 3) Homepage aggregate must stay honest: count/avg over approved rows only,
--    same signature/grants as 0011_review_stats.sql.
CREATE OR REPLACE FUNCTION public.public_review_stats()
RETURNS TABLE(total bigint, avg_rating numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT COUNT(*), ROUND(AVG(rating)::numeric, 1) FROM public.reviews WHERE approved
$$;

REVOKE EXECUTE ON FUNCTION public.public_review_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_review_stats() TO anon, authenticated, service_role;

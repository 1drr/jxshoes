-- 0011_review_stats.sql
-- MEGHRO v2 — Phase 2.6: honest aggregate review stats for the homepage.
-- The "1,850+ verified reviews" fabrication is replaced by the real table count/avg.
-- Read-only display RPC; SECURITY DEFINER with fixed search_path per 0008 pattern.

CREATE OR REPLACE FUNCTION public.public_review_stats()
RETURNS TABLE(total bigint, avg_rating numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT COUNT(*), ROUND(AVG(rating)::numeric, 1) FROM public.reviews
$$;

REVOKE EXECUTE ON FUNCTION public.public_review_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_review_stats() TO anon, authenticated, service_role;

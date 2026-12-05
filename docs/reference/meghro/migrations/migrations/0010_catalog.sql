-- 0010_catalog.sql
-- MEGHRO v2 — Phase 2.1: multi-category junction, per-product size chart, real reviews.
-- Money path stays untouched; catalog + social-proof tables only.
-- Patterns preserved from 0000 (has_role RLS, grants) and 0008/0009 (idempotency).

-- 1) Per-product size chart (jsonb, nullable = use category default / static guide)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS size_chart jsonb;

-- 2) Junction: a product can belong to additional categories (primary stays products.category_id)
CREATE TABLE IF NOT EXISTS public.product_categories (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, category_id)
);
GRANT SELECT ON public.product_categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_categories TO authenticated;
GRANT ALL ON public.product_categories TO service_role;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read product_categories" ON public.product_categories
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin write product_categories" ON public.product_categories
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE INDEX IF NOT EXISTS product_categories_category_idx ON public.product_categories (category_id);

-- Backfill once from the primary category so queries union both sources.
INSERT INTO public.product_categories (product_id, category_id)
SELECT p.id, p.category_id
FROM public.products p
WHERE p.category_id IS NOT NULL
ON CONFLICT (product_id, category_id) DO NOTHING;

-- 3) Real reviews (admin-managed seeded feedback; public read)
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  author_name text NOT NULL,
  location text NOT NULL DEFAULT '',
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read reviews" ON public.reviews
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin write reviews" ON public.reviews
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE INDEX IF NOT EXISTS reviews_product_created_idx ON public.reviews (product_id, created_at DESC);

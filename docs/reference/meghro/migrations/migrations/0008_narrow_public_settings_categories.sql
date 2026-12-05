CREATE OR REPLACE FUNCTION public.public_store_settings()
RETURNS TABLE(delivery_inside_dhaka numeric, delivery_outside_dhaka numeric, meta_pixel_id text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT s.delivery_inside_dhaka, s.delivery_outside_dhaka, s.meta_pixel_id FROM public.settings s WHERE s.id = 1 $$;
REVOKE EXECUTE ON FUNCTION public.public_store_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_store_settings() TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "public read settings" ON public.settings;
CREATE POLICY "admin read settings" ON public.settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "public read cats" ON public.categories;
CREATE POLICY "read cats with active products" ON public.categories FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.products p WHERE p.category_id = categories.id AND p.active) OR public.has_role(auth.uid(), 'admin'::app_role));
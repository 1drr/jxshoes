-- 0012_coupons.sql
-- MEGHRO v2 — Phase 3.1: coupons (money path — highest care).
-- Rules honored:
--   • Coupon CONFIG is managed in the admin panel; VALIDATION + REDEMPTION are
--     server-side only (SQL), never trusted from the client.
--   • place_order_with_email v2 (9 args, _coupon_code DEFAULT NULL) validates,
--     atomically redeems (concurrency-safe used_count++), and stores the
--     discount on the order. Discount applies to subtotal, never delivery.
--   • check_coupon(_code,_subtotal) is a narrow read-only RPC for the checkout UI.
--   • coupons table is admin-only (RLS) — no anon policy at all.

CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code = upper(code) AND length(code) BETWEEN 3 AND 30 AND code ~ '^[A-Z0-9_-]+$'),
  type text NOT NULL CHECK (type IN ('percent', 'fixed')),
  value numeric(10,2) NOT NULL CHECK (value > 0),
  min_subtotal numeric(10,2) NOT NULL DEFAULT 0,
  max_discount numeric(10,2),
  usage_limit int,
  used_count int NOT NULL DEFAULT 0,
  expires_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT coupons_percent_cap CHECK (type <> 'percent' OR value <= 100)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coupons TO authenticated;
GRANT ALL ON public.coupons TO service_role;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin all coupons" ON public.coupons
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS coupon_code text NOT NULL DEFAULT '';

-- Checkout UI helper: validate a coupon against a subtotal (read-only).
CREATE OR REPLACE FUNCTION public.check_coupon(_code text, _subtotal numeric)
RETURNS TABLE(valid boolean, discount numeric, reason text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.coupons%ROWTYPE;
  d numeric;
BEGIN
  SELECT * INTO c FROM public.coupons WHERE code = upper(btrim(coalesce(_code, '')));
  IF NOT FOUND THEN RETURN QUERY SELECT false::boolean, 0::numeric, 'invalid'::text; RETURN; END IF;
  IF NOT c.active THEN RETURN QUERY SELECT false::boolean, 0::numeric, 'inactive'::text; RETURN; END IF;
  IF c.expires_at IS NOT NULL AND c.expires_at < now() THEN RETURN QUERY SELECT false::boolean, 0::numeric, 'expired'::text; RETURN; END IF;
  IF c.usage_limit IS NOT NULL AND c.used_count >= c.usage_limit THEN RETURN QUERY SELECT false::boolean, 0::numeric, 'usage_limit'::text; RETURN; END IF;
  IF _subtotal < c.min_subtotal THEN RETURN QUERY SELECT false::boolean, 0::numeric, 'min_subtotal'::text; RETURN; END IF;
  d := CASE WHEN c.type = 'percent' THEN ROUND(_subtotal * c.value / 100, 2) ELSE c.value END;
  IF c.max_discount IS NOT NULL THEN d := LEAST(d, c.max_discount); END IF;
  d := GREATEST(0, LEAST(d, _subtotal));
  RETURN QUERY SELECT true::boolean, d, 'ok'::text;
END $$;
REVOKE ALL ON FUNCTION public.check_coupon(text, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_coupon(text, numeric) TO anon, authenticated, service_role;

-- v2 with server-side coupon redemption (8-arg legacy signature kept intact).
CREATE OR REPLACE FUNCTION public.place_order_with_email(
  _name text, _phone text, _address text, _area text, _inside_dhaka boolean,
  _note text, _items jsonb, _email text, _coupon_code text DEFAULT NULL
) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  order_num bigint;
  clean_email text := lower(trim(_email));
  it jsonb; p record; q int; _sub numeric := 0;
  c public.coupons%ROWTYPE; _disc numeric := 0; _code text; redeemed text;
BEGIN
  IF clean_email IS NULL OR length(clean_email) > 254 OR clean_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
    RAISE EXCEPTION 'Enter a valid email address';
  END IF;

  -- Preview subtotal with the SAME rules as place_order (clamp, active-only,
  -- sale_price) so the coupon decision matches the final money math.
  IF jsonb_typeof(_items) <> 'array' OR jsonb_array_length(_items) = 0 OR jsonb_array_length(_items) > 50 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(_items) LOOP
    q := greatest(1, least(20, (it->>'quantity')::int));
    SELECT * INTO p FROM public.products WHERE id = (it->>'product_id')::uuid AND active;
    IF NOT FOUND THEN RAISE EXCEPTION 'Product unavailable'; END IF;
    _sub := _sub + coalesce(p.sale_price, p.price) * q;
  END LOOP;

  _code := upper(btrim(coalesce(_coupon_code, '')));
  IF _code <> '' THEN
    SELECT * INTO c FROM public.coupons WHERE code = _code;
    IF NOT FOUND OR NOT c.active THEN RAISE EXCEPTION 'Coupon is not valid'; END IF;
    IF c.expires_at IS NOT NULL AND c.expires_at < now() THEN RAISE EXCEPTION 'Coupon has expired'; END IF;
    IF c.usage_limit IS NOT NULL AND c.used_count >= c.usage_limit THEN RAISE EXCEPTION 'Coupon usage limit reached'; END IF;
    IF _sub < c.min_subtotal THEN RAISE EXCEPTION 'Minimum subtotal ৳% required for this coupon', c.min_subtotal; END IF;
    _disc := CASE WHEN c.type = 'percent' THEN ROUND(_sub * c.value / 100, 2) ELSE c.value END;
    IF c.max_discount IS NOT NULL THEN _disc := LEAST(_disc, c.max_discount); END IF;
    _disc := GREATEST(0, LEAST(_disc, _sub));
  END IF;

  order_num := public.place_order(_name, _phone, _address, _area, _inside_dhaka, _note, _items);

  IF _disc > 0 THEN
    -- Atomic redemption: the guard in WHERE prevents over-redemption under
    -- concurrency; failure here raises and rolls back the whole order too.
    UPDATE public.coupons SET used_count = used_count + 1
      WHERE code = _code AND (usage_limit IS NULL OR used_count < usage_limit)
      RETURNING code INTO redeemed;
    IF redeemed IS NULL THEN RAISE EXCEPTION 'Coupon usage limit reached'; END IF;
    UPDATE public.orders
      SET discount_amount = _disc, coupon_code = _code, total = total - _disc
      WHERE order_number = order_num;
  END IF;

  UPDATE public.orders SET customer_email = clean_email WHERE order_number = order_num;
  RETURN order_num;
END;
$$;
REVOKE ALL ON FUNCTION public.place_order_with_email(text,text,text,text,boolean,text,jsonb,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order_with_email(text,text,text,text,boolean,text,jsonb,text,text) TO anon, authenticated, service_role;

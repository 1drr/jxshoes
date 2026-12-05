ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS bkash_number text NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_sender text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_submitted_at timestamptz;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS confirmation_sms_sent_at timestamptz;
ALTER TABLE public.orders ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('unpaid','submitted','verified'));

CREATE OR REPLACE FUNCTION public.delivery_payment_info(_order_number bigint, _phone text)
RETURNS TABLE(order_number bigint, delivery_charge numeric, payment_status text, bkash_number text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT o.order_number, o.delivery_charge, o.payment_status, s.bkash_number
  FROM public.orders o CROSS JOIN public.settings s
  WHERE s.id = 1 AND o.order_number = _order_number
    AND length(regexp_replace(coalesce(_phone,''), '\D', '', 'g')) BETWEEN 7 AND 15
    AND regexp_replace(o.phone, '\D', '', 'g') = regexp_replace(_phone, '\D', '', 'g')
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.submit_delivery_payment(_order_number bigint, _phone text, _sender text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s text := regexp_replace(coalesce(_sender,''), '\D', '', 'g');
BEGIN
  IF s !~ '^(88)?01[3-9][0-9]{8}$' THEN RAISE EXCEPTION 'Invalid bKash number'; END IF;
  IF length(regexp_replace(coalesce(_phone,''), '\D', '', 'g')) NOT BETWEEN 7 AND 15 THEN RAISE EXCEPTION 'Invalid phone'; END IF;
  UPDATE public.orders SET payment_sender = s, payment_status = 'submitted', payment_submitted_at = now()
  WHERE order_number = _order_number
    AND regexp_replace(phone, '\D', '', 'g') = regexp_replace(_phone, '\D', '', 'g')
    AND payment_status <> 'verified' AND status <> 'cancelled';
  RETURN FOUND;
END $$;

REVOKE ALL ON FUNCTION public.delivery_payment_info(bigint, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_delivery_payment(bigint, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delivery_payment_info(bigint, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_delivery_payment(bigint, text, text) TO anon, authenticated, service_role;
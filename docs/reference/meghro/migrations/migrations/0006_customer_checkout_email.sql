ALTER TABLE public.orders ADD COLUMN customer_email text;
ALTER TABLE public.orders ADD CONSTRAINT orders_customer_email_valid CHECK (customer_email IS NULL OR (length(customer_email) <= 254 AND customer_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'));
CREATE OR REPLACE FUNCTION public.place_order_with_email(_name text, _phone text, _address text, _area text, _inside_dhaka boolean, _note text, _items jsonb, _email text)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE order_num bigint; clean_email text := lower(trim(_email));
BEGIN
  IF clean_email IS NULL OR length(clean_email) > 254 OR clean_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
    RAISE EXCEPTION 'Enter a valid email address';
  END IF;
  order_num := public.place_order(_name, _phone, _address, _area, _inside_dhaka, _note, _items);
  UPDATE public.orders SET customer_email = clean_email WHERE order_number = order_num;
  RETURN order_num;
END;
$$;
REVOKE ALL ON FUNCTION public.place_order_with_email(text,text,text,text,boolean,text,jsonb,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order_with_email(text,text,text,text,boolean,text,jsonb,text) TO anon, authenticated, service_role;
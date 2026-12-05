CREATE TABLE public.order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  action text NOT NULL,
  actor_email text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX order_events_order_created_idx ON public.order_events (order_id, created_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_events TO authenticated;
GRANT ALL ON public.order_events TO service_role;

ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin all events" ON public.order_events
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.log_order_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
BEGIN
  BEGIN
    v_email := nullif(trim(coalesce(current_setting('request.jwt.claims', true), '')), '')::json ->> 'email';
  EXCEPTION WHEN others THEN
    v_email := NULL;
  END;
  v_email := coalesce(nullif(v_email, ''), 'customer');

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.order_events (order_id, action, actor_email) VALUES (NEW.id, 'placed', v_email);
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.order_events (order_id, action, actor_email) VALUES (NEW.id, 'status:' || NEW.status, v_email);
  END IF;

  IF NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
    INSERT INTO public.order_events (order_id, action, actor_email) VALUES (NEW.id, 'payment:' || NEW.payment_status, v_email);
  END IF;

  RETURN NEW;
END
$$;

CREATE TRIGGER orders_log_event AFTER INSERT OR UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.log_order_event();

INSERT INTO public.order_events (order_id, action, actor_email, created_at)
SELECT o.id, 'placed', 'customer', o.created_at
FROM public.orders o
WHERE NOT EXISTS (SELECT 1 FROM public.order_events e WHERE e.order_id = o.id AND e.action = 'placed');
-- 0013_moderator.sql
-- MEGHRO v2 — Phase 4.1: moderator role with guarded order RLS.
-- NOTE: the ALTER TYPE below MUST be applied in its own transaction before the
-- rest of this file (new enum values cannot be used in the same transaction).
-- Apply order: 1) ALTER TYPE alone  2) everything after it.

-- ── STEP 1 (run separately) ─────────────────────────────────────────────────
-- ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'moderator';

-- ── STEP 2 ──────────────────────────────────────────────────────────────────

-- Orders: admin OR moderator can SELECT/UPDATE; INSERT/DELETE stay admin-only.
DROP POLICY IF EXISTS "admin all orders" ON public.orders;
CREATE POLICY "admin moderator read orders" ON public.orders
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));
CREATE POLICY "admin moderator update orders" ON public.orders
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));
CREATE POLICY "admin insert orders" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete orders" ON public.orders
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admin all items" ON public.order_items;
CREATE POLICY "admin moderator read items" ON public.order_items
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));
CREATE POLICY "admin moderator update items" ON public.order_items
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));
CREATE POLICY "admin insert items" ON public.order_items
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete items" ON public.order_items
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'order_events') THEN
    NULL; -- no legacy policy on order_events; nothing to drop
  END IF;
END $$;
DROP POLICY IF EXISTS "admin all order_events" ON public.order_events;
CREATE POLICY "admin moderator read order_events" ON public.order_events
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));
CREATE POLICY "admin write order_events" ON public.order_events
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Trigger: moderators may ONLY change status, payment_status, payment_sender, note.
CREATE OR REPLACE FUNCTION public.guard_moderator_order_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Service-role / background jobs have no JWT — let them through.
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF public.has_role(auth.uid(), 'moderator') THEN
    IF NEW.customer_name IS DISTINCT FROM OLD.customer_name
      OR NEW.phone IS DISTINCT FROM OLD.phone
      OR NEW.address IS DISTINCT FROM OLD.address
      OR NEW.area IS DISTINCT FROM OLD.area
      OR NEW.inside_dhaka IS DISTINCT FROM OLD.inside_dhaka
      OR NEW.note IS DISTINCT FROM OLD.note
      OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
      OR NEW.delivery_charge IS DISTINCT FROM OLD.delivery_charge
      OR NEW.total IS DISTINCT FROM OLD.total
      OR NEW.discount_amount IS DISTINCT FROM OLD.discount_amount
      OR NEW.coupon_code IS DISTINCT FROM OLD.coupon_code
      OR NEW.customer_email IS DISTINCT FROM OLD.customer_email
      OR NEW.order_number IS DISTINCT FROM OLD.order_number
      OR NEW.payment_submitted_at IS DISTINCT FROM OLD.payment_submitted_at
      OR NEW.confirmation_sms_sent_at IS DISTINCT FROM OLD.confirmation_sms_sent_at
    THEN
      RAISE EXCEPTION 'Moderators can only update status, payment_status, payment_sender and note';
    END IF;
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Not permitted to update orders';
END;
$$;
DROP TRIGGER IF EXISTS orders_guard_moderator ON public.orders;
CREATE TRIGGER orders_guard_moderator
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.guard_moderator_order_update();

-- Admin-only role management (single role per user — replaces existing rows).
CREATE OR REPLACE FUNCTION public.set_user_role(_user_id uuid, _role public.app_role)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin only';
  END IF;
  IF _user_id = auth.uid() AND _role <> 'admin' THEN
    RAISE EXCEPTION 'You cannot demote your own admin account';
  END IF;
  DELETE FROM public.user_roles WHERE user_roles.user_id = _user_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role);
END;
$$;
REVOKE ALL ON FUNCTION public.set_user_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_user_role(uuid, public.app_role) TO authenticated, service_role;

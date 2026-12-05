ALTER TABLE public.products ADD COLUMN low_stock_threshold integer NOT NULL DEFAULT 10;

CREATE OR REPLACE FUNCTION public.track_order(_order_number bigint, _phone text)
RETURNS TABLE(order_number bigint, status text, placed_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT o.order_number, o.status, o.created_at
  FROM public.orders o
  WHERE o.order_number = _order_number
    AND length(regexp_replace(coalesce(_phone, ''), '[^0-9]', '', 'g')) BETWEEN 7 AND 15
    AND length(coalesce(_phone, '')) <= 30
    AND regexp_replace(o.phone, '[^0-9]', '', 'g') = regexp_replace(_phone, '[^0-9]', '', 'g')
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.track_order(bigint, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_order(bigint, text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_product_inventory()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.stock < 0 OR NEW.low_stock_threshold < 0 THEN
    RAISE EXCEPTION 'Stock quantity and low-stock threshold must be nonnegative';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_product_inventory BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.validate_product_inventory();

CREATE OR REPLACE FUNCTION public.reserve_order_item_stock()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.product_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.quantity <= 0 THEN RAISE EXCEPTION 'Quantity must be positive'; END IF;
  UPDATE public.products SET stock = stock - NEW.quantity
  WHERE id = NEW.product_id AND active AND stock >= NEW.quantity;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not enough stock. Please update your cart.'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER reserve_order_item_stock AFTER INSERT ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.reserve_order_item_stock();

CREATE OR REPLACE FUNCTION public.sync_cancelled_order_stock()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE item record;
BEGIN
  IF (OLD.status = 'cancelled') = (NEW.status = 'cancelled') THEN RETURN NEW; END IF;
  FOR item IN SELECT product_id, sum(quantity)::integer AS quantity FROM public.order_items
    WHERE order_id = NEW.id AND product_id IS NOT NULL GROUP BY product_id ORDER BY product_id
  LOOP
    IF NEW.status = 'cancelled' THEN
      UPDATE public.products SET stock = stock + item.quantity WHERE id = item.product_id;
    ELSE
      UPDATE public.products SET stock = stock - item.quantity WHERE id = item.product_id AND stock >= item.quantity;
      IF NOT FOUND THEN RAISE EXCEPTION 'Not enough stock to reopen this order'; END IF;
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;
CREATE TRIGGER sync_cancelled_order_stock AFTER UPDATE OF status ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.sync_cancelled_order_stock();
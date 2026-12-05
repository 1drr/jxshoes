/**
 * Supabase-backed orders repository (engine baseline).
 * The money path is delegated to the SECURITY DEFINER RPCs
 * (place_order_with_email / check_coupon / …) exactly as the engine
 * contract requires — server-authoritative validation, pricing, stock
 * reservation and coupon redemption in ONE Postgres transaction.
 * G2 re-implements these as D1 batch() routes with the same semantics.
 *
 * Client-side reads use the anon client (RLS: orders are admin-only, so
 * anonymous clients receive nothing); the server-side email flow uses the
 * service-role client through a narrow re-verified query.
 */
import { supabase } from "@/integrations/supabase/client";
import type { OrdersRepository, PlaceOrderInput } from "../types";

function rpcError(method: string, error: { message: string; code?: string }): Error {
  const e = new Error(`${method} failed: ${error.message}`);
  (e as Error & { code?: string }).code = error.code;
  return e;
}

export function supabaseOrdersRepository(): OrdersRepository {
  return {
    async listOrders() {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },

    async listOrderItems(orderId) {
      const { data, error } = await supabase.from("order_items").select("*").eq("order_id", orderId);
      if (error) throw error;
      return data ?? [];
    },

    async listAllOrderItems() {
      const { data, error } = await supabase.from("order_items").select("*");
      if (error) throw error;
      return data ?? [];
    },

    async listOrderEvents(orderId) {
      const { data, error } = await supabase
        .from("order_events")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },

    async getOrder(id) {
      const { data, error } = await supabase.from("orders").select("*").eq("id", id).single();
      if (error) throw error;
      return data ?? null;
    },

    async updateOrder(id, patch) {
      const { error } = await supabase.from("orders").update(patch).eq("id", id);
      if (error) throw error;
    },

    async placeOrder(input: PlaceOrderInput) {
      const { data, error } = await supabase.rpc("place_order_with_email", {
        _name: input.name,
        _email: input.email ?? "",
        _phone: input.phone,
        _address: input.address,
        _area: input.area,
        _inside_dhaka: input.insideDhaka,
        _note: input.note,
        _items: input.items,
        _coupon_code: input.couponCode ?? "",
      });
      if (error) throw rpcError("place_order_with_email", error);
      return Number(data);
    },

    async checkCoupon(code, subtotal) {
      const { data, error } = await supabase.rpc("check_coupon", {
        _code: code,
        _subtotal: subtotal,
      });
      if (error) throw rpcError("check_coupon", error);
      const row = data?.[0];
      return {
        valid: Boolean(row?.valid),
        discount: row?.discount == null ? null : Number(row.discount),
        reason: (row?.reason ?? "invalid") as "invalid" | "inactive" | "expired" | "usage_limit" | "min_subtotal" | "ok",
      };
    },

    async trackOrder(orderNumber, phone) {
      const { data, error } = await supabase.rpc("track_order", {
        _order_number: orderNumber,
        _phone: phone,
      });
      if (error) throw rpcError("track_order", error);
      const row = data?.[0];
      return row
        ? {
            order_number: Number(row.order_number),
            status: String(row.status),
            placed_at: String(row.placed_at),
          }
        : null;
    },

    async deliveryPaymentInfo(orderNumber, phone) {
      const { data, error } = await supabase.rpc("delivery_payment_info", {
        _order_number: orderNumber,
        _phone: phone,
      });
      if (error) throw rpcError("delivery_payment_info", error);
      const row = data?.[0];
      return row
        ? {
            order_number: Number(row.order_number),
            delivery_charge: Number(row.delivery_charge),
            payment_status: String(row.payment_status),
            bkash_number: String(row.bkash_number ?? ""),
          }
        : null;
    },

    async submitDeliveryPayment(orderNumber, phone, sender) {
      const { data, error } = await supabase.rpc("submit_delivery_payment", {
        _order_number: orderNumber,
        _phone: phone,
        _sender: sender,
      });
      if (error) throw rpcError("submit_delivery_payment", error);
      return Boolean(data);
    },

    async getOrderForEmail(orderNumber, phone) {
      // Server-only: service-role client, re-verified against the requester's
      // phone digits — mirrors the original route guards (30-min window is
      // enforced by the caller).
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const digits = (s: string) => s.replace(/\D/g, "").slice(-11);
      const { data: order } = await supabaseAdmin
        .from("orders")
        .select(
          "id, order_number, customer_name, customer_email, phone, address, area, subtotal, delivery_charge, total, created_at"
        )
        .eq("order_number", orderNumber)
        .maybeSingle();
      if (!order || !order.customer_email || digits(order.phone) !== digits(phone)) {
        return null;
      }
      const { data: items } = await supabaseAdmin
        .from("order_items")
        .select("product_name, size, quantity, unit_price")
        .eq("order_id", order.id);
      return {
        ...order,
        customer_email: order.customer_email ?? "",
        subtotal: Number(order.subtotal),
        delivery_charge: Number(order.delivery_charge),
        total: Number(order.total),
        items: (items ?? []).map((i: { product_name: string; size: string | null; quantity: number; unit_price: number }) => ({
          product_name: i.product_name,
          size: i.size,
          quantity: i.quantity,
          unit_price: Number(i.unit_price),
        })),
      };
    },
  };
}

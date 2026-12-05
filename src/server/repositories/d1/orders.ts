/**
 * D1 orders repository — the money path (ENGINE_SPEC §2/§3/§16).
 *
 * placeOrder runs in ONE db.batch() transaction:
 *   1. per-item guard INSERTs (batch_guards) that FAIL the statement when
 *      the product is missing/inactive/out-of-stock — D1 then rolls the
 *      whole batch back (an UPDATE matching zero rows would NOT fail it;
 *      this is the documented conditional-atomic pattern, verified in
 *      current D1 docs);
 *   2. conditional stock reservation UPDATEs (stock = stock - q WHERE
 *      stock >= q AND active), rows-changed verified post-batch as
 *      defense in depth;
 *   3. coupon guard + atomic redemption (used_count guard);
 *   4. order-number counter bump (unique numbers serialize on this row);
 *   5. order + items + 'placed' event inserts;
 *   6. guard cleanup.
 * Cancel/restore stock and payment/status events run in one batch with the
 * same guard technique. Actor emails ride order_events exactly like the
 * Postgres trigger did (ENGINE_SPEC §3 log_order_event).
 */
import type { D1Database } from "@cloudflare/workers-types";
import { iso, now } from "../../d1/client";
import { toCoupon, toOrder, toOrderEvent, toOrderItem, type CouponRow, type OrderRow } from "../../d1/rows";
import type { OrderUpdate, OrdersRepository, PlaceOrderInput } from "../types";
import { sha256Hex, timingSafeEqualHex, uuid } from "../util";

// ── Shared guards ──────────────────────────────────────────────────────────

/** BD mobile: ^(\+?88)?01[3-9]\d{8}$ — checked on digit-stripped input. */
const BD_MOBILE = /^01[3-9]\d{8}$/;
export const bdDigits = (s: string): string => s.replace(/\D/g, "").replace(/^88/, "");
export const isBdMobile = (s: string): boolean => BD_MOBILE.test(bdDigits(s));

const digits = (s: string): string => s.replace(/\D/g, "");

/** Order-error with a stable code for route-level HTTP mapping. */
export class OrderEngineError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "OrderEngineError";
  }
}

export interface PlaceOrderActor {
  email: string | null;
}

// ── Money math (ENGINE_SPEC §2.2 — identical to the engine) ───────────────

export function couponDiscount(
  coupon: Pick<CouponRow, "type" | "value" | "min_subtotal" | "max_discount">,
  subtotal: number,
): number {
  let disc =
    coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.max_discount != null && coupon.max_discount > 0) disc = Math.min(disc, coupon.max_discount);
  return Math.max(0, Math.min(disc, subtotal));
}

export function couponCheckReason(
  coupon: CouponRow | null,
  at: number,
): "invalid" | "inactive" | "expired" | "usage_limit" | "min_subtotal" | "ok" {
  if (!coupon) return "invalid";
  if (!coupon.active) return "inactive";
  if (coupon.expires_at != null && coupon.expires_at <= at) return "expired";
  if (coupon.usage_limit != null && coupon.used_count >= coupon.usage_limit) return "usage_limit";
  return "ok";
}

/** ISO string | boolean | epoch → unixepoch seconds (truthy-but-invalid → now). */
function toEpoch(v: unknown): number | null {
  if (v == null || v === false || v === "") return null;
  if (typeof v === "number" && Number.isFinite(v)) return v > 1e12 ? Math.floor(v / 1000) : v;
  const t = new Date(String(v)).getTime();
  return Number.isFinite(t) ? Math.floor(t / 1000) : now();
}

// ── Repository ─────────────────────────────────────────────────────────────

export function d1OrdersRepository(db: D1Database): OrdersRepository & {
  placeOrder(input: PlaceOrderInput, actor?: PlaceOrderActor): Promise<number>;
  updateOrder(id: string, patch: OrderUpdate, actor?: PlaceOrderActor): Promise<void>;
} {
  const repo = {
    async listOrders() {
      const { results } = await db
        .prepare(`SELECT * FROM orders ORDER BY created_at DESC`)
        .all<OrderRow>();
      return (results ?? []).map(toOrder);
    },

    async listOrderItems(orderId: string) {
      const { results } = await db
        .prepare(`SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid`)
        .bind(orderId)
        .all<{ id: string; order_id: string; product_id: string | null; product_name: string; size: string | null; color: string | null; unit_price: number; quantity: number }>();
      return (results ?? []).map(toOrderItem);
    },

    async listAllOrderItems() {
      const { results } = await db.prepare(`SELECT * FROM order_items`).all<{
        id: string;
        order_id: string;
        product_id: string | null;
        product_name: string;
        size: string | null;
        color: string | null;
        unit_price: number;
        quantity: number;
      }>();
      return (results ?? []).map(toOrderItem);
    },

    async listOrderEvents(orderId: string) {
      const { results } = await db
        .prepare(`SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at DESC, rowid DESC`)
        .bind(orderId)
        .all<{ id: string; order_id: string; action: string; actor_email: string | null; created_at: number }>();
      return (results ?? []).map(toOrderEvent);
    },

    async getOrder(id: string) {
      const row = await db.prepare(`SELECT * FROM orders WHERE id = ?`).bind(id).first<OrderRow>();
      return row ? toOrder(row) : null;
    },

    // ── The money path ─────────────────────────────────────────────────────
    async placeOrder(input: PlaceOrderInput, actor?: PlaceOrderActor): Promise<number> {
      // 1. Validation (ENGINE_SPEC §2.1): same lengths/limits as the RPC.
      const name = (input.name ?? "").trim();
      const phone = (input.phone ?? "").trim();
      const address = (input.address ?? "").trim();
      const area = (input.area ?? "").trim();
      const note = (input.note ?? "").trim();
      if (!name || !phone || !address) throw new OrderEngineError("invalid_input", "Name, phone and address are required.");
      if (name.length > 100) throw new OrderEngineError("invalid_input", "Name exceeds 100 characters.");
      if (phone.length > 20) throw new OrderEngineError("invalid_input", "Phone exceeds 20 characters.");
      if (address.length > 500) throw new OrderEngineError("invalid_input", "Address exceeds 500 characters.");
      if (note.length > 500) throw new OrderEngineError("invalid_input", "Note exceeds 500 characters.");
      if (!isBdMobile(phone)) throw new OrderEngineError("invalid_input", "A valid Bangladeshi mobile number is required.");

      let customerEmail: string | null = null;
      if (input.email != null && input.email.trim() !== "") {
        customerEmail = input.email.trim().toLowerCase();
        if (customerEmail.length > 254 || !/^[^ @]+@[^ @]+\.[^ @]+$/.test(customerEmail)) {
          throw new OrderEngineError("invalid_input", "Invalid email address.");
        }
      }

      const items = Array.isArray(input.items) ? input.items : [];
      if (items.length < 1 || items.length > 50) {
        throw new OrderEngineError("invalid_items", "An order needs between 1 and 50 line items.");
      }

      // 2. Clamp + snapshot pricing (server truth; client totals ignored).
      const clamped = items.map((it) => ({
        product_id: String(it.product_id ?? ""),
        quantity: Math.min(20, Math.max(1, Math.floor(Number(it.quantity) || 1))),
        size: (it.size ?? "").slice(0, 10) || null,
        color: (it.color ?? "").slice(0, 30) || null,
      }));
      const ids = [...new Set(clamped.map((c) => c.product_id))];
      if (ids.some((id) => !id)) throw new OrderEngineError("invalid_items", "Every line item needs a product.");

      // Read products + delivery fee + coupon BEFORE the batch (snapshot
      // pricing, ADR-004); stock/active/limits re-checked inside the batch.
      const placeholders = ids.map(() => "?").join(",");
      const { results: productRows } = await db
        .prepare(`SELECT id, name, price, sale_price, active, stock FROM products WHERE id IN (${placeholders})`)
        .bind(...ids)
        .all<{ id: string; name: string; price: number; sale_price: number | null; active: number; stock: number }>();
      const products = new Map((productRows ?? []).map((p) => [p.id, p]));
      for (const c of clamped) {
        const p = products.get(c.product_id);
        if (!p || p.active !== 1) {
          throw new OrderEngineError("product_unavailable", "A product in your cart is no longer available.");
        }
      }

      const settings = await db
        .prepare(`SELECT delivery_inside_dhaka, delivery_outside_dhaka FROM settings WHERE id = 1`)
        .first<{ delivery_inside_dhaka: number; delivery_outside_dhaka: number }>();
      const delivery = input.insideDhaka
        ? settings?.delivery_inside_dhaka ?? 60
        : settings?.delivery_outside_dhaka ?? 120;

      // 3. Subtotal with the SAME clamps so coupon math matches final totals.
      const lineItems = clamped.map((c) => {
        const p = products.get(c.product_id)!;
        const unitPrice = p.sale_price ?? p.price;
        return { ...c, productName: p.name, unitPrice };
      });
      const subtotal = lineItems.reduce((s, li) => s + li.unitPrice * li.quantity, 0);

      // 4. Coupon pre-check (full validation happens atomically in the batch).
      let couponCode = "";
      let discount = 0;
      let couponRow: CouponRow | null = null;
      const rawCoupon = (input.couponCode ?? "").trim().toUpperCase();
      if (rawCoupon) {
        couponRow = await db
          .prepare(`SELECT * FROM coupons WHERE code = ?`)
          .bind(rawCoupon)
          .first<CouponRow>();
        const reason = couponCheckReason(couponRow, now());
        if (!couponRow) throw new OrderEngineError("coupon_invalid", "Coupon not found.");
        if (reason !== "ok") {
          // Preview-style rejection (route maps to 409 with the reason).
          throw new OrderEngineError(`coupon_${reason}`, `Coupon rejected: ${reason}.`);
        }
        if (subtotal < couponRow.min_subtotal) {
          throw new OrderEngineError("coupon_min_subtotal", "Order subtotal is below the coupon minimum.");
        }
        couponCode = couponRow.code;
        discount = couponDiscount(couponRow, subtotal);
      }

      const total = subtotal + delivery - discount;
      const orderId = uuid();
      const at = now();
      const actorEmail = actor?.email ?? "customer";

      // 5. THE batch — everything commits or nothing does.
      const stmts: ReturnType<D1Database["prepare"]>[] = [];

      // 5a. Guard: each item's product exists, is active, and has stock.
      for (const li of lineItems) {
        stmts.push(
          db
            .prepare(
              `INSERT INTO batch_guards (ok) VALUES (COALESCE((SELECT CASE WHEN active = 1 AND stock >= ?2 THEN 1 ELSE 0 END FROM products WHERE id = ?1), 0))`,
            )
            .bind(li.product_id, li.quantity),
        );
      }
      // 5b. Conditional reservation (UPDATE ... WHERE stock >= qty).
      for (const li of lineItems) {
        stmts.push(
          db
            .prepare(`UPDATE products SET stock = stock - ?2 WHERE id = ?1 AND active = 1 AND stock >= ?2`)
            .bind(li.product_id, li.quantity),
        );
      }
      // 5c. Coupon guard + atomic redemption (over-redemption impossible).
      //     Distinct guard table (coupon_ok) so a failed batch maps to a
      //     precise reason code instead of a generic 500.
      if (couponRow) {
        stmts.push(
          db
            .prepare(
              `INSERT INTO coupon_guards (coupon_ok) VALUES (COALESCE((SELECT CASE WHEN active = 1 AND (usage_limit IS NULL OR used_count < usage_limit) AND (expires_at IS NULL OR expires_at > ?2) THEN 1 ELSE 0 END FROM coupons WHERE code = ?1), 0))`,
            )
            .bind(couponRow.code, at),
        );
        stmts.push(
          db
            .prepare(
              `UPDATE coupons SET used_count = used_count + 1 WHERE code = ?1 AND active = 1 AND (usage_limit IS NULL OR used_count < usage_limit) AND (expires_at IS NULL OR expires_at > ?2)`,
            )
            .bind(couponRow.code, at),
        );
      }
      // 5d. Order number: bump the counter row (concurrent orders serialize).
      const counterIdx = stmts.length;
      stmts.push(db.prepare(`UPDATE counters SET value = value + 1 WHERE name = 'orders' RETURNING value`));
      // 5e. Order row — number read from the just-bumped counter, same tx.
      stmts.push(
        db
          .prepare(
            `INSERT INTO orders (id, order_number, customer_name, phone, address, area, inside_dhaka, note, subtotal, delivery_charge, discount_amount, coupon_code, total, status, payment_status, customer_email, created_at)
             VALUES (?, (SELECT value FROM counters WHERE name = 'orders'), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'unpaid', ?, ?)`,
          )
          .bind(orderId, name, phone, address, area, input.insideDhaka ? 1 : 0, note || null, subtotal, delivery, discount, couponCode, total, customerEmail, at),
      );
      // 5f. Item snapshots.
      for (const li of lineItems) {
        stmts.push(
          db
            .prepare(
              `INSERT INTO order_items (id, order_id, product_id, product_name, size, color, unit_price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            )
            .bind(uuid(), orderId, li.product_id, li.productName, li.size, li.color, li.unitPrice, li.quantity),
        );
      }
      // 5g. History event.
      stmts.push(
        db
          .prepare(`INSERT INTO order_events (id, order_id, action, actor_email, created_at) VALUES (?, ?, 'placed', ?, ?)`)
          .bind(uuid(), orderId, actorEmail, at),
      );
      // 5h. Guard cleanup (a failed batch rolled back anyway).
      stmts.push(db.prepare(`DELETE FROM batch_guards`));
      stmts.push(db.prepare(`DELETE FROM coupon_guards`));

      let results: Awaited<ReturnType<D1Database["batch"]>>;
      try {
        results = await db.batch(stmts);
      } catch (e) {
        const msg = String((e as Error)?.message ?? "");
        if (msg.includes("coupon_ok")) {
          // Redemption guard tripped (race between pre-check and commit).
          throw new OrderEngineError("coupon_usage_limit", "This coupon was just used up. Please retry without it.");
        }
        if (msg.includes("CHECK constraint failed")) {
          // Stock guard (ok = 1) tripped, or a table CHECK (qty/price).
          throw new OrderEngineError("insufficient_stock", "Not enough stock for one or more items.");
        }
        if (msg.includes("orders.order_number")) {
          throw new OrderEngineError("order_number_conflict", "Order number conflict — please retry.");
        }
        throw e;
      }

      // 6. Defense in depth: every reservation UPDATE must have changed 1 row.
      const firstReservation = lineItems.length; // after `lineItems.length` guards
      for (let i = 0; i < lineItems.length; i++) {
        const changes = results[firstReservation + i]?.meta?.changes ?? 0;
        if (changes !== 1) {
          // Cannot happen when the guard passed (single serialized tx); if it
          // ever does, surface it loudly instead of shipping a broken order.
          throw new OrderEngineError("reservation_failed", "Stock reservation failed — please retry.");
        }
      }

      // 7. Order number for the client (fallback read by id is race-free).
      const fromReturning = results[counterIdx]?.results?.[0] as { value?: number } | undefined;
      if (fromReturning?.value != null) return Number(fromReturning.value);
      const row = await db
        .prepare(`SELECT order_number FROM orders WHERE id = ?`)
        .bind(orderId)
        .first<{ order_number: number }>();
      if (!row) throw new OrderEngineError("reservation_failed", "Order could not be read back after placement.");
      return row.order_number;
    },

    async checkCoupon(code: string, subtotal: number) {
      const clean = (code ?? "").trim().toUpperCase();
      if (!clean) return { valid: false, discount: null, reason: "invalid" as const };
      const row = await db.prepare(`SELECT * FROM coupons WHERE code = ?`).bind(clean).first<CouponRow>();
      if (!row) return { valid: false, discount: null, reason: "invalid" as const };
      const reason = couponCheckReason(row, now());
      if (reason !== "ok") return { valid: false, discount: null, reason };
      if (subtotal < row.min_subtotal) return { valid: false, discount: null, reason: "min_subtotal" as const };
      return { valid: true, discount: couponDiscount(row, subtotal), reason: "ok" as const };
    },

    async trackOrder(orderNumber: number, phone: string) {
      const rawPhone = (phone ?? "").slice(0, 30);
      const phoneDigits = digits(rawPhone);
      if (phoneDigits.length < 7 || phoneDigits.length > 15) return null;
      if (!Number.isSafeInteger(orderNumber) || orderNumber <= 0) return null;
      const rows = await db
        .prepare(`SELECT order_number, status, created_at, phone FROM orders WHERE order_number = ?`)
        .bind(orderNumber)
        .all<{ order_number: number; status: string; created_at: number; phone: string }>();
      const row = (rows.results ?? [])[0];
      if (!row) return null;
      // Constant-time-ish comparison: compare SHA-256 digests, not strings.
      const [a, b] = await Promise.all([sha256Hex(digits(row.phone)), sha256Hex(phoneDigits)]);
      if (!timingSafeEqualHex(a, b)) return null;
      return { order_number: row.order_number, status: row.status, placed_at: iso(row.created_at) };
    },

    async deliveryPaymentInfo(orderNumber: number, phone: string) {
      const phoneDigits = digits(phone);
      if (phoneDigits.length < 7 || phoneDigits.length > 15) return null;
      const rows = await db
        .prepare(`SELECT order_number, delivery_charge, payment_status, phone FROM orders WHERE order_number = ?`)
        .bind(orderNumber)
        .all<{ order_number: number; delivery_charge: number; payment_status: string; phone: string }>();
      const row = (rows.results ?? [])[0];
      if (!row) return null;
      const [a, b] = await Promise.all([sha256Hex(digits(row.phone)), sha256Hex(phoneDigits)]);
      if (!timingSafeEqualHex(a, b)) return null;
      const settings = await db
        .prepare(`SELECT bkash_number FROM settings WHERE id = 1`)
        .first<{ bkash_number: string }>();
      return {
        order_number: row.order_number,
        delivery_charge: row.delivery_charge,
        payment_status: row.payment_status,
        bkash_number: settings?.bkash_number ?? "",
      };
    },

    async submitDeliveryPayment(orderNumber: number, phone: string, sender: string) {
      const senderClean = (sender ?? "").trim();
      if (!isBdMobile(senderClean)) {
        throw new OrderEngineError("invalid_sender", "Sender number must be a Bangladeshi mobile number.");
      }
      const phoneDigits = digits(phone);
      if (phoneDigits.length < 7 || phoneDigits.length > 15) return false;
      const rows = await db
        .prepare(`SELECT id, phone, payment_status, status FROM orders WHERE order_number = ?`)
        .bind(orderNumber)
        .all<{ id: string; phone: string; payment_status: string; status: string }>();
      const row = (rows.results ?? [])[0];
      if (!row) return false;
      const [a, b] = await Promise.all([sha256Hex(digits(row.phone)), sha256Hex(phoneDigits)]);
      if (!timingSafeEqualHex(a, b)) return false;
      if (row.payment_status === "verified" || row.status === "cancelled") return false;
      const res = await db
        .prepare(
          `UPDATE orders SET payment_sender = ?, payment_status = 'submitted', payment_submitted_at = ? WHERE id = ? AND payment_status <> 'verified' AND status <> 'cancelled'`,
        )
        .bind(senderClean, now(), row.id)
        .run();
      if ((res.meta?.changes ?? 0) === 1) {
        await db
          .prepare(
            `INSERT INTO order_events (id, order_id, action, actor_email, created_at) VALUES (?, ?, 'payment:submitted', 'customer', ?)`,
          )
          .bind(uuid(), row.id, now())
          .run();
      }
      return true;
    },

    // ── Admin updates: status/payment transitions with stock + history ────
    async updateOrder(id: string, patch: OrderUpdate, actor?: PlaceOrderActor): Promise<void> {
      const before = await db.prepare(`SELECT * FROM orders WHERE id = ?`).bind(id).first<OrderRow>();
      if (!before) throw new OrderEngineError("not_found", "Order not found.");
      const actorEmail = actor?.email ?? null;

      // Moderator column policy (ENGINE_SPEC §3 guard_moderator_order_update)
      // is enforced at the route/authz layer; this method applies the patch.
      const sets: string[] = [];
      const vals: unknown[] = [];
      const statusChanged = patch.status !== undefined && patch.status !== before.status;
      const paymentChanged =
        patch.payment_status !== undefined && patch.payment_status !== before.payment_status;
      if (patch.status !== undefined) {
        sets.push("status = ?");
        vals.push(patch.status);
      }
      if (patch.payment_status !== undefined) {
        sets.push("payment_status = ?");
        vals.push(patch.payment_status);
      }
      if (patch.payment_sender !== undefined) {
        sets.push("payment_sender = ?");
        vals.push(patch.payment_sender);
      }
      if (patch.note !== undefined) {
        sets.push("note = ?");
        vals.push(patch.note);
      }
      if (patch.confirmation_sms_sent_at !== undefined) {
        sets.push("confirmation_sms_sent_at = ?");
        vals.push(toEpoch(patch.confirmation_sms_sent_at));
      }
      if (patch.payment_submitted_at !== undefined) {
        sets.push("payment_submitted_at = ?");
        vals.push(toEpoch(patch.payment_submitted_at));
      }
      if (!sets.length) return;

      const stmts: ReturnType<D1Database["prepare"]>[] = [
        db.prepare(`UPDATE orders SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, id),
      ];

      // Stock sync on cancellation transitions (ENGINE_SPEC §3
      // sync_cancelled_order_stock): into 'cancelled' → restore; out of
      // 'cancelled' → re-reserve with a guard (fails loudly if short).
      if (statusChanged) {
        const items = await db
          .prepare(`SELECT product_id, quantity FROM order_items WHERE order_id = ? AND product_id IS NOT NULL`)
          .bind(id)
          .all<{ product_id: string; quantity: number }>();
        const cancelling = patch.status === "cancelled" && before.status !== "cancelled";
        const restoring = before.status === "cancelled" && patch.status !== "cancelled";
        for (const it of items.results ?? []) {
          if (cancelling) {
            stmts.push(
              db
                .prepare(`UPDATE products SET stock = stock + ?2 WHERE id = ?1`)
                .bind(it.product_id, it.quantity),
            );
          } else if (restoring) {
            stmts.push(
              db
                .prepare(
                  `INSERT INTO batch_guards (ok) VALUES (COALESCE((SELECT CASE WHEN stock >= ?2 THEN 1 ELSE 0 END FROM products WHERE id = ?1), 0))`,
                )
                .bind(it.product_id, it.quantity),
            );
            stmts.push(
              db
                .prepare(`UPDATE products SET stock = stock - ?2 WHERE id = ?1 AND stock >= ?2`)
                .bind(it.product_id, it.quantity),
            );
          }
        }
        stmts.push(
          db
            .prepare(`INSERT INTO order_events (id, order_id, action, actor_email, created_at) VALUES (?, ?, ?, ?, ?)`)
            .bind(uuid(), id, `status:${patch.status}`, actorEmail ?? "customer", now()),
        );
      }
      if (paymentChanged) {
        stmts.push(
          db
            .prepare(`INSERT INTO order_events (id, order_id, action, actor_email, created_at) VALUES (?, ?, ?, ?, ?)`)
            .bind(uuid(), id, `payment:${patch.payment_status}`, actorEmail ?? "customer", now()),
        );
      }
      stmts.push(db.prepare(`DELETE FROM batch_guards`));
      try {
        await db.batch(stmts);
      } catch (e) {
        const msg = String((e as Error)?.message ?? "");
        if (msg.includes("CHECK constraint failed")) {
          // Re-reserve guard: not enough stock to un-cancel this order.
          throw new OrderEngineError("insufficient_stock", "Not enough stock to restore this order.");
        }
        throw e;
      }
    },

    async getOrderForEmail(orderNumber: number, phone: string) {
      const rows = await db
        .prepare(`SELECT * FROM orders WHERE order_number = ?`)
        .bind(orderNumber)
        .all<OrderRow>();
      const row = (rows.results ?? [])[0];
      if (!row) return null;
      // Last-11-digits match (route contract, mirrors the Supabase impl).
      const last11 = (s: string) => digits(s).slice(-11);
      if (last11(row.phone) !== last11(phone ?? "")) return null;
      if (!row.customer_email) return null;
      const { results: items } = await db
        .prepare(`SELECT product_name, size, quantity, unit_price FROM order_items WHERE order_id = ?`)
        .bind(row.id)
        .all<{ product_name: string; size: string | null; quantity: number; unit_price: number }>();
      return {
        id: row.id,
        order_number: row.order_number,
        customer_name: row.customer_name,
        customer_email: row.customer_email,
        phone: row.phone,
        address: row.address,
        area: row.area,
        subtotal: row.subtotal,
        delivery_charge: row.delivery_charge,
        total: row.total,
        created_at: toOrder(row).created_at,
        items: (items ?? []).map((i) => ({
          product_name: i.product_name,
          size: i.size,
          quantity: i.quantity,
          unit_price: i.unit_price,
        })),
      };
    },
  };
  return repo as never;
}

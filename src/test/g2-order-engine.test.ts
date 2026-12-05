/**
 * G2 order-engine tests — the money path against real SQLite (D1 semantics:
 * batch transactions, STRICT CHECK constraints, conditional updates).
 * Covers ENGINE_SPEC §2.1/2.2/2.3/2.5 + the Postgres trigger invariants §3.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { asD1, testD1, type MockD1 } from "./d1-mock";
import { d1OrdersRepository, OrderEngineError } from "@/server/repositories/d1/orders";

let db: MockD1;
let repo: ReturnType<typeof d1OrdersRepository>;

function seedProduct(overrides: Record<string, unknown> = {}): string {
  const id = String(overrides["id"] ?? crypto.randomUUID());
  const price = Number(overrides["price"] ?? 2000);
  const stock = Number(overrides["stock"] ?? 5);
  const active = Number(overrides["active"] ?? 1);
  const slug = String(overrides["slug"] ?? `test-shoe-${id.slice(0, 8)}`);
  db.exec(
    `INSERT INTO products (id, name, slug, description, price, stock, active, sizes, colors, images)
     VALUES ('${id}', 'Test Shoe', '${slug}', 'desc', ${price}, ${stock}, ${active}, '["40","41"]', '["Black"]', '[]')`,
  );
  return id;
}

function seedCoupon(overrides: Record<string, unknown> = {}): string {
  const id = crypto.randomUUID();
  const code = String(overrides["code"] ?? id.slice(0, 8).toUpperCase());
  db.exec(
    `INSERT INTO coupons (id, code, type, value, min_subtotal, max_discount, usage_limit, active)
     VALUES ('${id}', '${code}', '${overrides["type"] ?? "percent"}', ${overrides["value"] ?? 10}, ${overrides["min_subtotal"] ?? 0}, ${
      overrides["max_discount"] == null ? "NULL" : overrides["max_discount"]
    }, ${overrides["usage_limit"] == null ? "NULL" : overrides["usage_limit"]}, ${overrides["active"] ?? 1})`,
  );
  return code;
}

const baseInput = (productId: string, quantity = 1) => ({
  name: "Test Customer",
  phone: "01712345678",
  address: "House 1, Road 2",
  area: "Dhaka",
  insideDhaka: true,
  note: "",
  email: "guest@example.com",
  couponCode: null,
  items: [{ product_id: productId, quantity, size: "41", color: "Black" }],
});

beforeEach(() => {
  db = testD1();
  repo = d1OrdersRepository(asD1(db));
});

describe("placeOrder — happy path", () => {
  it("assigns sequential order numbers starting at 1001 and reserves stock", async () => {
    const p = seedProduct();
    const n1 = await repo.placeOrder(baseInput(p, 2));
    const n2 = await repo.placeOrder(baseInput(p, 1));
    expect(n1).toBe(1001);
    expect(n2).toBe(1002);
    expect(db.raw<{ stock: number }>("SELECT stock FROM products WHERE id = ?", p)[0].stock).toBe(2);
  });

  it("snapshots price and name at order time (server truth)", async () => {
    const p = seedProduct();
    await repo.placeOrder(baseInput(p, 1));
    const items = db.raw<{ product_name: string; unit_price: number; size: string }>(
      "SELECT product_name, unit_price, size FROM order_items",
    );
    expect(items).toHaveLength(1);
    expect(items[0].product_name).toBe("Test Shoe");
    expect(items[0].unit_price).toBe(2000);
    expect(items[0].size).toBe("41");
  });

  it("computes totals from settings delivery fees", async () => {
    const p = seedProduct();
    await repo.placeOrder({ ...baseInput(p, 2), insideDhaka: true });
    const order = db.raw<{ subtotal: number; delivery_charge: number; total: number }>(
      "SELECT subtotal, delivery_charge, total FROM orders",
    )[0];
    expect(order.subtotal).toBe(4000);
    expect(order.delivery_charge).toBe(60);
    expect(order.total).toBe(4060);
  });

  it("uses sale_price when present and ignores tampered client input", async () => {
    const p = seedProduct();
    db.exec(`UPDATE products SET sale_price = 1500 WHERE id = '${p}'`);
    await repo.placeOrder(baseInput(p, 1));
    const items = db.raw<{ unit_price: number }>("SELECT unit_price FROM order_items");
    expect(items[0].unit_price).toBe(1500); // not the list price
  });

  it("clamps quantity to 1-20 and line count to 50", async () => {
    const p = seedProduct({ stock: 50 });
    await repo.placeOrder(baseInput(p, 99)); // clamps to 20
    expect(db.raw<{ quantity: number }>("SELECT quantity FROM order_items")[0].quantity).toBe(20);
    await expect(
      repo.placeOrder({
        ...baseInput(p, 1),
        items: Array.from({ length: 51 }, () => ({ product_id: p, quantity: 1, size: null, color: null })),
      }),
    ).rejects.toMatchObject({ code: "invalid_items" });
  });

  it("records the placed event with the actor", async () => {
    const p = seedProduct();
    await repo.placeOrder(baseInput(p, 1), { email: "admin@jxshoes.test" });
    const events = db.raw<{ action: string; actor_email: string }>("SELECT action, actor_email FROM order_events");
    expect(events).toHaveLength(1);
    expect(events[0].action).toBe("placed");
    expect(events[0].actor_email).toBe("admin@jxshoes.test");
  });
});

describe("placeOrder — integrity guards", () => {
  it("rejects oversells and rolls the whole batch back", async () => {
    const p = seedProduct({ stock: 2 });
    await expect(repo.placeOrder(baseInput(p, 3))).rejects.toMatchObject({ code: "insufficient_stock" });
    // Nothing persisted: no order, no items, no counter bump, stock intact.
    expect(db.raw("SELECT COUNT(*) AS c FROM orders")[0].c).toBe(0);
    expect(db.raw("SELECT COUNT(*) AS c FROM order_items")[0].c).toBe(0);
    expect(db.raw<{ value: number }>("SELECT value FROM counters WHERE name='orders'")[0].value).toBe(1000);
    expect(db.raw<{ stock: number }>("SELECT stock FROM products WHERE id = ?", p)[0].stock).toBe(2);
  });

  it("rejects missing or inactive products", async () => {
    await expect(repo.placeOrder(baseInput("nonexistent", 1))).rejects.toMatchObject({ code: "product_unavailable" });
    const p = seedProduct();
    db.exec(`UPDATE products SET active = 0 WHERE id = '${p}'`);
    await expect(repo.placeOrder(baseInput(p, 1))).rejects.toMatchObject({ code: "product_unavailable" });
  });

  it("validates BD phone numbers and field lengths", async () => {
    const p = seedProduct();
    await expect(repo.placeOrder({ ...baseInput(p), phone: "0123456789" })).rejects.toMatchObject({ code: "invalid_input" });
    await expect(repo.placeOrder({ ...baseInput(p), name: "x".repeat(101) })).rejects.toMatchObject({ code: "invalid_input" });
  });

  it("cleans guard rows after every batch", async () => {
    const p = seedProduct();
    await repo.placeOrder(baseInput(p, 1));
    expect(db.raw("SELECT COUNT(*) AS c FROM batch_guards")[0].c).toBe(0);
    expect(db.raw("SELECT COUNT(*) AS c FROM coupon_guards")[0].c).toBe(0);
  });
});

describe("placeOrder — coupons", () => {
  it("applies percent math with rounding and clamps to subtotal", async () => {
    const p = seedProduct({ price: 3333 });
    const code = seedCoupon({ type: "percent", value: 10 });
    const orderNumber = await repo.placeOrder({ ...baseInput(p, 3), couponCode: code });
    const order = db.raw<{ subtotal: number; discount_amount: number; total: number; coupon_code: string }>(
      "SELECT subtotal, discount_amount, total, coupon_code FROM orders WHERE order_number = ?",
      orderNumber,
    )[0];
    expect(order.subtotal).toBe(9999);
    expect(order.discount_amount).toBe(1000); // round(999.9)
    expect(order.total).toBe(9999 - 1000 + 60);
    expect(order.coupon_code).toBe(code);
  });

  it("honors max_discount caps and fixed amounts", async () => {
    const p = seedProduct();
    const capped = seedCoupon({ type: "percent", value: 50, max_discount: 300 });
    await repo.placeOrder({ ...baseInput(p, 2), couponCode: capped });
    expect(db.raw<{ discount_amount: number }>("SELECT discount_amount FROM orders")[0].discount_amount).toBe(300);

    const fixed = seedCoupon({ type: "fixed", value: 250 });
    await repo.placeOrder({ ...baseInput(p, 1), couponCode: fixed });
    expect(db.raw<{ discount_amount: number }>("SELECT discount_amount FROM orders WHERE order_number = 1002")[0].discount_amount).toBe(250);
  });

  it("rejects inactive, expired, exhausted and below-minimum coupons", async () => {
    const p = seedProduct();
    const inactive = seedCoupon({ active: 0 });
    await expect(repo.placeOrder({ ...baseInput(p), couponCode: inactive })).rejects.toMatchObject({ code: "coupon_inactive" });

    const expired = seedCoupon();
    db.exec(`UPDATE coupons SET expires_at = 1 WHERE code = '${expired}'`);
    await expect(repo.placeOrder({ ...baseInput(p), couponCode: expired })).rejects.toMatchObject({ code: "coupon_expired" });

    const exhausted = seedCoupon({ usage_limit: 1 });
    db.exec(`UPDATE coupons SET used_count = 1 WHERE code = '${exhausted}'`);
    await expect(repo.placeOrder({ ...baseInput(p), couponCode: exhausted })).rejects.toMatchObject({ code: "coupon_usage_limit" });

    const minimum = seedCoupon({ min_subtotal: 999999 });
    await expect(repo.placeOrder({ ...baseInput(p), couponCode: minimum })).rejects.toMatchObject({ code: "coupon_min_subtotal" });
  });

  it("redemptions increment used_count exactly once per order", async () => {
    const p = seedProduct();
    const code = seedCoupon({ usage_limit: 2 });
    await repo.placeOrder({ ...baseInput(p), couponCode: code });
    await repo.placeOrder({ ...baseInput(p), couponCode: code });
    expect(db.raw<{ used_count: number }>("SELECT used_count FROM coupons WHERE code = ?", code)[0].used_count).toBe(2);
    await expect(repo.placeOrder({ ...baseInput(p), couponCode: code })).rejects.toMatchObject({ code: "coupon_usage_limit" });
  });
});

describe("checkCoupon preview", () => {
  it("mirrors the order-time math with reason codes", async () => {
    const p = seedProduct();
    const code = seedCoupon({ type: "percent", value: 10 });
    expect(await repo.checkCoupon(code, 1000)).toMatchObject({ valid: true, discount: 100, reason: "ok" });
    expect(await repo.checkCoupon("NOPE", 1000)).toMatchObject({ valid: false, reason: "invalid" });
    const minimum = seedCoupon({ min_subtotal: 5000 });
    expect(await repo.checkCoupon(minimum, 1000)).toMatchObject({ valid: false, reason: "min_subtotal" });
    void p;
  });
});

describe("trackOrder / deliveryPaymentInfo (phone guards)", () => {
  it("tracks only with matching phone digits; wrong phone yields null", async () => {
    const p = seedProduct();
    const n = await repo.placeOrder(baseInput(p, 1));
    expect(await repo.trackOrder(n, "01712345678")).toMatchObject({ order_number: n, status: "pending" });
    // Digits compare exactly (ENGINE_SPEC §2.3): a different-digit phone
    // never matches, even if it dials the same subscriber.
    expect(await repo.trackOrder(n, "8801712345678")).toBeNull();
    expect(await repo.trackOrder(n, "01999999999")).toBeNull();
    expect(await repo.trackOrder(n, "short")).toBeNull();
  });

  it("payment info requires the phone match and serves the settings bkash number", async () => {
    const p = seedProduct();
    const n = await repo.placeOrder(baseInput(p, 1));
    db.exec(`UPDATE settings SET bkash_number = '01711223344' WHERE id = 1`);
    const info = await repo.deliveryPaymentInfo(n, "01712345678");
    expect(info).toMatchObject({ delivery_charge: 60, payment_status: "unpaid", bkash_number: "01711223344" });
    expect(await repo.deliveryPaymentInfo(n, "01800000000")).toBeNull();
  });

  it("submitDeliveryPayment validates BD sender numbers and state", async () => {
    const p = seedProduct();
    const n = await repo.placeOrder(baseInput(p, 1));
    await expect(repo.submitDeliveryPayment(n, "01712345678", "0123456")).rejects.toMatchObject({ code: "invalid_sender" });
    expect(await repo.submitDeliveryPayment(n, "01712345678", "01811112222")).toBe(true);
    expect(db.raw<{ payment_status: string }>("SELECT payment_status FROM orders WHERE order_number = ?", n)[0].payment_status).toBe("submitted");
    // wrong phone → false, no state change
    expect(await repo.submitDeliveryPayment(n, "01999999999", "01811112222")).toBe(false);
  });
});

describe("updateOrder — status history + stock sync", () => {
  it("cancels restore stock and un-cancel re-reserves (guarded)", async () => {
    const p = seedProduct({ stock: 3 });
    const n = await repo.placeOrder(baseInput(p, 2));
    const orderId = db.raw<{ id: string }>("SELECT id FROM orders WHERE order_number = ?", n)[0].id;

    // stock was 3, the order reserved 2 → 1 left; cancel restores to 3.
    await repo.updateOrder(orderId, { status: "cancelled" }, { email: "admin@jxshoes.test" });
    expect(db.raw<{ stock: number }>("SELECT stock FROM products WHERE id = ?", p)[0].stock).toBe(3);

    // un-cancel re-reserves the same quantity → back to 1.
    await repo.updateOrder(orderId, { status: "confirmed" }, { email: "admin@jxshoes.test" });
    expect(db.raw<{ stock: number }>("SELECT stock FROM products WHERE id = ?", p)[0].stock).toBe(1);
  });

  it("refuses to un-cancel when stock ran out", async () => {
    const p = seedProduct({ stock: 3 });
    const n = await repo.placeOrder(baseInput(p, 3));
    const orderId = db.raw<{ id: string }>("SELECT id FROM orders WHERE order_number = ?", n)[0].id;
    await repo.updateOrder(orderId, { status: "cancelled" });
    // someone else buys the rest
    db.exec(`UPDATE products SET stock = 0 WHERE id = '${p}'`);
    await expect(repo.updateOrder(orderId, { status: "confirmed" })).rejects.toBeInstanceOf(Error);
    expect(db.raw<{ status: string }>("SELECT status FROM orders WHERE id = ?", orderId)[0].status).toBe("cancelled");
  });

  it("emits status and payment events with the actor", async () => {
    const p = seedProduct();
    const n = await repo.placeOrder(baseInput(p, 1));
    const orderId = db.raw<{ id: string }>("SELECT id FROM orders WHERE order_number = ?", n)[0].id;
    await repo.updateOrder(orderId, { status: "confirmed", payment_status: "verified" }, { email: "mod@jxshoes.test" });
    const actions = db.raw<{ action: string; actor_email: string }>(
      "SELECT action, actor_email FROM order_events ORDER BY created_at, rowid",
    ).map((e) => `${e.action}|${e.actor_email}`);
    expect(actions).toContain("placed|customer");
    expect(actions).toContain("status:confirmed|mod@jxshoes.test");
    expect(actions).toContain("payment:verified|mod@jxshoes.test");
  });
});

describe("race conditions (concurrent placeOrder)", () => {
  it("never oversells: 25 concurrent single-qty orders against stock 10", async () => {
    const p = seedProduct({ stock: 10 });
    const attempts = Array.from({ length: 25 }, () => repo.placeOrder(baseInput(p, 1)).catch((e) => e));
    const results = await Promise.all(attempts);
    const successes = results.filter((r) => typeof r === "number");
    const failures = results.filter((r) => r instanceof OrderEngineError);
    expect(successes).toHaveLength(10);
    expect(failures).toHaveLength(15);
    expect(failures.every((f) => (f as OrderEngineError).code === "insufficient_stock")).toBe(true);
    // Final stock exactly zero, unique sequential numbers, no orphan rows.
    expect(db.raw<{ stock: number }>("SELECT stock FROM products WHERE id = ?", p)[0].stock).toBe(0);
    const numbers = db.raw<{ order_number: number }>("SELECT order_number FROM orders ORDER BY order_number").map((r) => r.order_number);
    expect(new Set(numbers).size).toBe(10);
    expect(numbers).toEqual(Array.from({ length: 10 }, (_, i) => 1001 + i));
    expect(db.raw("SELECT COUNT(*) AS c FROM order_items")[0].c).toBe(10);
  });

  it("redeems a single-use coupon exactly once under concurrency", async () => {
    const p = seedProduct({ stock: 50 });
    const code = seedCoupon({ usage_limit: 1, type: "fixed", value: 100 });
    const attempts = Array.from({ length: 12 }, () =>
      repo.placeOrder({ ...baseInput(p, 1), couponCode: code }).catch((e) => e),
    );
    const results = await Promise.all(attempts);
    const successes = results.filter((r) => typeof r === "number");
    expect(successes).toHaveLength(1);
    expect(db.raw<{ used_count: number }>("SELECT used_count FROM coupons WHERE code = ?", code)[0].used_count).toBe(1);
    expect(db.raw("SELECT COUNT(*) AS c FROM orders WHERE coupon_code = ?", code)[0].c).toBe(1);
  });
});

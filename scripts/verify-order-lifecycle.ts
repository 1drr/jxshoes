#!/usr/bin/env node
/**
 * scripts/verify-order-lifecycle.ts — end-to-end G2 engine verification.
 *
 * Drives the deployed Worker through the FULL money path:
 *   bootstrap first admin (one-time token) → admin session → seed a
 *   product → guest place_order (stock reservation + coupon math) →
 *   track_order → delivery payment info/submit → moderator column
 *   policy check → status transitions (confirm, verify payment, ship,
 *   deliver) → cancel with stock restore → stock assertions throughout.
 *
 * Usage:
 *   node scripts/verify-order-lifecycle.ts https://<worker-url> [bootstrapToken]
 *
 * The bootstrap token comes from the BOOTSTRAP_ADMIN_TOKEN Worker secret
 * (local file /tmp/bootstrap-token.txt by default). Nothing is sent to
 * real people: no email/SMS provider is configured on staging.
 */
/* eslint-disable @typescript-eslint/no-explicit-any -- dev verification script */
import { readFileSync } from "node:fs";

const base = process.argv[2] ?? "https://jxshoes-staging.standby-app.workers.dev";
let bootstrapToken = process.argv[3] ?? "";
try {
  bootstrapToken = bootstrapToken || readFileSync("/tmp/bootstrap-token.txt", "utf8").trim();
} catch {}

const API = { "X-JxShoes-Api": "1", "Content-Type": "application/json" };
let cookie = "";
let productId2: string | undefined;
let failures = 0;

function check(name, ok, detail = "") {
  console.log(`${ok ? "  ✓" : "  ✗"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

async function call(
  path,
  method = "GET",
  body: unknown = undefined,
  useCookie = true,
): Promise<{ status: number; json: any }> {
  const headers: Record<string, string> = { ...API };
  if (useCookie && cookie) headers["Cookie"] = cookie;
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function main() {
  console.log(`Order lifecycle verification against ${base}\n`);

  // 1. Bootstrap the first admin (no users exist on a fresh DB).
  console.log("1) First-admin bootstrap");
  let admin = await call("/api/auth/bootstrap", "POST", {
    token: bootstrapToken,
    email: "owner@jxshoes.test",
    password: "jxshoes-staging-verify-1",
    fullName: "Verification Owner",
  }, false);
  if (admin.status === 403) {
    // Already bootstrapped from a previous run: sign in instead.
    console.log("  (already bootstrapped — signing in with the known test account)");
    const login = await call("/api/auth/login", "POST", {
      email: "owner@jxshoes.test",
      password: "jxshoes-staging-verify-1",
    }, false);
    check("sign-in", login.status === 200, JSON.stringify(login.json).slice(0, 120));
    admin = { status: login.status, json: login.json } as typeof admin;
  } else {
    check("bootstrap created first admin", admin.status === 201, JSON.stringify(admin.json).slice(0, 120));
  }
  if (failures) return finish();

  // 2. Session introspection (cookie round-trip).
  console.log("\n2) Session (HttpOnly cookie)");
  const session = await call("/api/auth/session", "GET");
  check("session returns the admin", session.json?.role === "admin" || session.json?.userId != null, JSON.stringify(session.json).slice(0, 120));
  check("raw token never exposed", session.json?.accessToken == null);

  // 3. Seed a product through the admin API.
  console.log("\n3) Admin: create test product");
  const slug = `verify-shoe-${Date.now()}`;
  const product = await call("/api/admin/products", "POST", {
    name: "Verification Runner",
    slug,
    description: "Order lifecycle verification shoe",
    price: 2500,
    stock: 3,
    active: true,
    sizes: ["40", "41"],
    colors: ["Black"],
    images: [],
  });
  check("product created", product.status === 201, JSON.stringify(product.json).slice(0, 80));
  const productId = product.json?.id;
  const catalog = await call("/api/store/catalog?type=products", "GET", undefined, false);
  check("product visible in public catalog", (catalog.json ?? []).some((p) => p.slug === slug));

  // 4. Guest checkout — the money path.
  console.log("\n4) Guest checkout (place_order)");
  const orderPhone = "01712345678";
  const place = await call("/api/orders", "POST", {
    name: "Lifecycle Verifier",
    phone: orderPhone,
    address: "House 1, Road 2, Dhanmondi",
    area: "Dhaka",
    insideDhaka: true,
    note: "verification order",
    email: `guest+${Date.now()}@jxshoes.test`,
    items: [{ product_id: productId, quantity: 2, size: "41", color: "Black" }],
  }, false);
  check("order placed", place.status === 201, JSON.stringify(place.json).slice(0, 120));
  const orderNumber = place.json?.orderNumber;
  check("order number from counter (>=1001)", Number.isInteger(orderNumber) && orderNumber >= 1001, String(orderNumber));

  // 4b. Oversell guard: request more than remaining stock.
  const oversell = await call("/api/orders", "POST", {
    name: "Oversell Probe",
    phone: "01812345678",
    address: "House 1, Road 2",
    area: "Dhaka",
    insideDhaka: false,
    note: "",
    items: [{ product_id: productId, quantity: 2, size: "41", color: "" }], // only 1 left
  }, false);
  check("oversell rejected (409)", oversell.status === 409, JSON.stringify(oversell.json).slice(0, 100));

  // 4c. Tamper probe: fake product id.
  const tamper = await call("/api/orders", "POST", {
    name: "Tamper Probe", phone: "01712345678", address: "A", area: "B", insideDhaka: true, note: "",
    items: [{ product_id: "not-a-real-product", quantity: 1 }],
  }, false);
  check("unknown product rejected", tamper.status === 409 || tamper.status === 400, JSON.stringify(tamper.json).slice(0, 80));

  // 5. Track order.
  console.log("\n5) track_order (order# + phone)");
  const track = await call("/api/track-order", "POST", { orderNumber: String(orderNumber), phone: orderPhone }, false);
  check("tracking with matching phone", track.json?.order_number === orderNumber && track.json?.status === "pending", JSON.stringify(track.json).slice(0, 100));
  const wrongPhone = await call("/api/track-order", "POST", { orderNumber: String(orderNumber), phone: "01999999999" }, false);
  check("tracking with wrong phone → null", wrongPhone.json === null);

  // 6. Delivery payment flow.
  console.log("\n6) bKash delivery-fee flow");
  const info = await call("/api/delivery-payment", "POST", { mode: "info", orderNumber: String(orderNumber), phone: orderPhone }, false);
  check("payment info after phone match", info.json?.delivery_charge === 60 && info.json?.payment_status === "unpaid", JSON.stringify(info.json).slice(0, 120));
  const submit = await call("/api/delivery-payment", "POST", { mode: "submit", orderNumber: String(orderNumber), phone: orderPhone, sender: "01811112222" }, false);
  check("sender number submitted", submit.json?.ok === true, JSON.stringify(submit.json).slice(0, 80));

  // 7. Admin order surface + events.
  console.log("\n7) Admin orders surface");
  const orders = await call("/api/admin/orders", "GET");
  const mine = (orders.json ?? []).find((o) => o.order_number === orderNumber);
  check("order listed for admin", Boolean(mine));
  check("payment_status submitted", mine?.payment_status === "submitted");
  const events = await call(`/api/admin/orders?events=${mine?.id ?? ""}`, "GET");
  const actions = (events.json ?? []).map((e) => e.action);
  check("history: placed + payment:submitted", actions.includes("placed") && actions.includes("payment:submitted"), actions.join(","));

  // 8. Status transitions with actor + stock.
  console.log("\n8) Status transitions");
  await call("/api/admin/orders", "PATCH", { id: mine.id, patch: { status: "confirmed", payment_status: "verified" } }, true);
  await call("/api/admin/orders", "PATCH", { id: mine.id, patch: { status: "shipped" } }, true);
  await call("/api/admin/orders", "PATCH", { id: mine.id, patch: { status: "delivered" } }, true);
  const delivered = await call(`/api/admin/orders?id=${mine.id}`, "GET");
  check("delivered + verified", delivered.json?.status === "delivered" && delivered.json?.payment_status === "verified");
  const events2 = await call(`/api/admin/orders?events=${mine.id}`, "GET");
  const actions2 = (events2.json ?? []).map((e) => e.action);
  check("event trail with actors", ["status:confirmed", "payment:verified", "status:shipped", "status:delivered"].every((a) => actions2.includes(a)), actions2.join(","));
  check("actors recorded", (events2.json ?? []).some((e) => e.action === "status:confirmed" && e.actor_email?.includes("jxshoes.test")));

  // 9. Cancel → stock restore.
  console.log("\n9) Cancel and stock restore");
  await call("/api/admin/orders", "PATCH", { id: mine.id, patch: { status: "cancelled" } }, true);
  const cancelled = await call(`/api/admin/orders?id=${mine.id}`);
  check("cancelled", cancelled.json?.status === "cancelled");
  const productAfter = await call("/api/admin/products", "GET");
  const restored = (productAfter.json ?? []).find((p) => p.id === productId);
  check("stock restored (3 again)", restored?.stock === 3, `stock=${restored?.stock}`);

  // 10. Coupon setup: seed product 2, clean up product 1.
  console.log("\n10) Coupon setup");
  const slug2 = `verify-coupon-${Date.now()}`;
  const product2 = await call("/api/admin/products", "POST", {
    name: "Coupon Verification Shoe", slug: slug2, description: "",
    price: 5000, stock: 5, active: true, sizes: ["40"], colors: ["Black"], images: [],
  });
  check("second product created", product2.status === 201);
  productId2 = product2.json?.id;
  const del = await call(`/api/admin/products?id=${productId}`, "DELETE");
  check("first test product removed", del.status === 200);

  // 11. Coupon flow: create → redeem with exact math → limit guard.
  console.log("\n11) Coupons");
  const couponCode = `VERIFY${Date.now() % 100000}`;
  const coupon = await call("/api/admin/coupons", "POST", {
    code: couponCode, type: "percent", value: 10, min_subtotal: 0,
    max_discount: null, usage_limit: 1, expires_at: null, active: true,
  });
  check("coupon created", coupon.status === 201, JSON.stringify(coupon.json).slice(0, 80));
  const preview = await call("/api/coupons/check", "POST", { code: couponCode, subtotal: 5000 }, false);
  check("check_coupon math (10% of 5000)", preview.json?.valid === true && preview.json?.discount === 500, JSON.stringify(preview.json).slice(0, 80));
  const placeCoupon = await call("/api/orders", "POST", {
    name: "Coupon Verifier", phone: "01700000001", address: "House 2", area: "Dhaka",
    insideDhaka: false, note: "", couponCode,
    items: [{ product_id: productId2, quantity: 1, size: "40", color: "Black" }],
  }, false);
  check("order with coupon placed", placeCoupon.status === 201, JSON.stringify(placeCoupon.json).slice(0, 80));
  const order2 = ((await call("/api/admin/orders", "GET")).json ?? []).find((o) => o.order_number === placeCoupon.json?.orderNumber);
  check("discount applied (5000 - 500 + 120 delivery)", order2?.discount_amount === 500 && order2?.total === 4620 && order2?.coupon_code === couponCode,
    `disc=${order2?.discount_amount} total=${order2?.total}`);
  const reuse = await call("/api/coupons/check", "POST", { code: couponCode, subtotal: 5000 }, false);
  check("coupon exhausted after 1 use", reuse.json?.valid === false && reuse.json?.reason === "usage_limit", JSON.stringify(reuse.json).slice(0, 80));

  // 12. Moderator boundary: invite, sign in, verify orders-only + columns.
  console.log("\n12) Moderator policy (orders only, column-guarded)");
  const modEmail = `mod+${Date.now()}@jxshoes.test`;
  const invite = await call("/api/admin/users", "POST", {
    email: modEmail, fullName: "Verification Mod", role: "moderator", tempPassword: "mod-temp-pass-1",
  });
  check("moderator invited", invite.status === 201, JSON.stringify(invite.json).slice(0, 80));
  const adminCookie = cookie;
  cookie = "";
  const modLogin = await call("/api/auth/login", "POST", { email: modEmail, password: "mod-temp-pass-1" }, false);
  check("moderator sign-in (must_change_password)", modLogin.status === 200 && modLogin.json?.mustChangePassword === true, JSON.stringify(modLogin.json).slice(0, 100));
  const modOrders = await call("/api/admin/orders", "GET");
  check("moderator can list orders", Array.isArray(modOrders.json) && modOrders.json.length >= 2);
  const modStatus = await call("/api/admin/orders", "PATCH", { id: order2.id, patch: { status: "confirmed" } });
  check("moderator may set status", modStatus.status === 200);
  const modColumns = await call("/api/admin/orders", "PATCH", { id: order2.id, patch: { customer_name: "HACKED" } });
  check("moderator column policy blocks customer_name", modColumns.status === 403, JSON.stringify(modColumns.json).slice(0, 80));
  const modProducts = await call("/api/admin/products", "GET");
  check("moderator blocked from products", modProducts.status === 403);
  const modCoupons = await call("/api/admin/coupons", "GET");
  check("moderator blocked from coupons", modCoupons.status === 403);
  cookie = adminCookie;

  // 13. Authorization boundary probes.
  console.log("\n13) Authorization boundaries");
  const noAuth = await call("/api/admin/orders", "GET", undefined, false);
  check("orders without session → 401", noAuth.status === 401);
  const csrf = await fetch(`${base}/api/admin/orders`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{}" });
  check("PATCH without CSRF marker → 403", csrf.status === 403);

  // 14. Settings instant-live proof (GLOBAL RULE 4): write via admin API,
  //     read the public endpoint IMMEDIATELY — the value must change without
  //     any deploy (before/after pair).
  console.log("\n14) Settings instant-live (before/after)");
  const before = await fetch(`${base}/api/public/settings`).then((r) => r.json());
  const feeBefore = before?.delivery_inside_dhaka ?? 60;
  const feeNew = feeBefore === 55 ? 56 : 55;
  const put = await call("/api/admin/settings", "PUT", { delivery_inside_dhaka: feeNew });
  check("admin settings PUT accepted", put.status === 200, JSON.stringify(put.json).slice(0, 80));
  const after = await fetch(`${base}/api/public/settings`).then((r) => r.json());
  check(
    `public settings reflect the write instantly (${feeBefore} → ${after?.delivery_inside_dhaka})`,
    after?.delivery_inside_dhaka === feeNew,
  );
  // Restore the original value (leave staging tidy).
  await call("/api/admin/settings", "PUT", { delivery_inside_dhaka: feeBefore });
  const feeRestored = await fetch(`${base}/api/public/settings`).then((r) => r.json());
  check("original fee restored", feeRestored?.delivery_inside_dhaka === feeBefore);

  // 15. Order email → queue (guards hold; delivery is provider-gated).
  //     Uses the FIRST order (it carries a customer_email; the coupon order
  //     intentionally does not).
  console.log("\n15) Order email queue");
  const emailRes = await call("/api/order-email", "POST", {
    orderNumber: orderNumber,
    phone: orderPhone,
  }, false);
  check("order email accepted (queued)", emailRes.json?.sent === true || emailRes.status === 503,
    `status=${emailRes.status} ${JSON.stringify(emailRes.json).slice(0, 80)}`);

  return finish();
}

function finish() {
  console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed.");
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error("verification crashed:", e);
  process.exit(1);
});

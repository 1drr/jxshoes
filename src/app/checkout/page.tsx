"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/lib/cart";
import { checkCoupon, placeOrder, type CouponCheckResult } from "@/lib/orders";
import { publicSettingsQuery as settingsQuery, taka } from "@/lib/store";
import { trackPixel } from "@/lib/meta-pixel";
import { customerEmailSchema } from "@/lib/checkout-validation";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  email: customerEmailSchema,
  phone: z.string().trim().regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladeshi phone number"),
  address: z.string().trim().min(5, "Enter your full address").max(500),
  area: z.string().trim().min(2, "Enter your district / area").max(100),
  note: z.string().max(500).optional(),
});

const REASON_COPY: Record<string, string> = {
  invalid: "কুপন কোডটি সঠিক নয়",
  inactive: "এই কুপনটি এখন চালু নেই",
  expired: "কুপনের মেয়াদ শেষ হয়ে গেছে",
  usage_limit: "কুপনটির ব্যবহারসীমা শেষ হয়ে গেছে",
  min_subtotal: "এই কুপনের জন্য সর্বনিম্ন অর্ডারের পরিমাণ প্রয়োজন",
};

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const { data: settings } = useQuery(settingsQuery);
  const router = useRouter();
  const [insideDhaka, setInsideDhaka] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", area: "", note: "" });
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);

  const delivery = Number(insideDhaka ? settings?.delivery_inside_dhaka ?? 60 : settings?.delivery_outside_dhaka ?? 120);
  const discount = appliedCoupon?.discount ?? 0;
  const displayTotal = Math.max(0, subtotal - discount) + delivery; // display only — server is truth

  // Deep-link support: /checkout?coupon=CODE prefills and auto-applies.
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("coupon");
    if (param) setCouponInput(param.trim().toUpperCase());
  }, []);

  useEffect(() => {
    if (items.length) {
      trackPixel("InitiateCheckout", { value: subtotal, currency: "BDT", num_items: items.length });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyCoupon = async (codeRaw?: string) => {
    const code = (codeRaw ?? couponInput).trim().toUpperCase();
    if (!code) {
      toast.error("কুপন কোড লিখুন");
      return;
    }
    setCouponBusy(true);
    let res: CouponCheckResult;
    try {
      res = await checkCoupon(code, subtotal);
    } catch {
      setCouponBusy(false);
      toast.error("কুপন যাচাই করা যায়নি — আবার চেষ্টা করুন");
      return;
    }
    setCouponBusy(false);
    if (!res.valid) {
      setAppliedCoupon(null);
      toast.error(REASON_COPY[res.reason] ?? "কুপনটি প্রযোজ্য নয়");
      return;
    }
    setAppliedCoupon({ code, discount: Number(res.discount) });
    setCouponInput(code);
    toast.success(`কুপন ${code} প্রয়োগ হয়েছে — ছাড় ${taka(Number(res.discount))}`);
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    toast.success("কুপন বাদ দেওয়া হয়েছে");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check your details");
      return;
    }
    setBusy(true);
    let data: number;
    try {
      data = await placeOrder({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        address: parsed.data.address,
        area: parsed.data.area,
        insideDhaka,
        note: parsed.data.note ?? "",
        couponCode: appliedCoupon?.code ?? "",
        items: items.map((i) => ({ product_id: i.product_id, size: i.size, color: i.color, quantity: i.quantity })),
      });
    } catch (err) {
      setBusy(false);
      const message = err instanceof Error ? err.message : "";
      toast.error(message.includes("Not enough stock") ? "Not enough stock. Please update your cart." : "Could not place order. Please try again.");
      return;
    }
    setBusy(false);

    trackPixel(
      "Purchase",
      {
        value: displayTotal,
        currency: "BDT",
        content_ids: items.map((i) => i.product_id),
        content_type: "product",
        num_items: items.reduce((s, i) => s + i.quantity, 0),
      },
      `order-${data}`
    );

    void fetch("/api/order-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber: Number(data), phone: parsed.data.phone }),
    }).catch(() => {});

    clear();
    sessionStorage.setItem("jxshoes-pay-phone", parsed.data.phone);
    router.push(`/pay/${data}`);
  };

  if (items.length === 0) {
    return (
      <StoreLayout>
        <div className="py-20 text-center">
          Your cart is empty.{" "}
          <Link href="/shop" className="underline">
            Shop now
          </Link>
        </div>
      </StoreLayout>
    );
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <StoreLayout>
      <form onSubmit={submit} className="mx-auto grid max-w-5xl gap-10 px-4 py-10 md:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <h1 className="text-5xl font-bold uppercase">Checkout</h1>
          <div>
            <Label>Full name</Label>
            <Input value={form.name} onChange={set("name")} />
          </div>
          <div>
            <Label htmlFor="customer-email">Email address</Label>
            <Input
              id="customer-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={form.email}
              onChange={set("email")}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <Label>Phone number</Label>
            <Input value={form.phone} onChange={set("phone")} placeholder="01XXXXXXXXX" inputMode="tel" />
          </div>
          <div>
            <Label>Full address</Label>
            <Textarea value={form.address} onChange={set("address")} />
          </div>
          <div>
            <Label>District / Area</Label>
            <Input value={form.area} onChange={set("area")} />
          </div>
          <div>
            <Label>Delivery location</Label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[true, false].map((v) => (
                <button
                  type="button"
                  key={String(v)}
                  onClick={() => setInsideDhaka(v)}
                  className={`rounded-md border p-3 text-left text-sm ${
                    insideDhaka === v ? "border-primary bg-secondary font-semibold" : ""
                  }`}
                >
                  {v ? "Inside Dhaka" : "Outside Dhaka"}
                  <br />
                  <span className="text-muted-foreground">
                    {taka(v ? settings?.delivery_inside_dhaka ?? 60 : settings?.delivery_outside_dhaka ?? 120)}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>Order note (optional)</Label>
            <Textarea value={form.note} onChange={set("note")} />
          </div>
        </div>
        <aside className="h-fit rounded-lg border bg-card p-5">
          <h2 className="text-2xl font-bold uppercase">Order summary</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((i) => (
              <li key={`${i.product_id}-${i.size}-${i.color}`} className="flex justify-between gap-2">
                <span>
                  {i.name} ({i.size}) × {i.quantity}
                </span>
                <span>{taka(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{taka(subtotal)}</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between font-semibold text-emerald-700">
                <span>Discount ({appliedCoupon.code})</span>
                <span>−{taka(appliedCoupon.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery</span>
              <span>{taka(delivery)}</span>
            </div>
            <div className="flex justify-between pt-2 text-lg font-bold">
              <span>Total</span>
              <span>{taka(displayTotal)}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              চূড়ান্ত হিসাব অর্ডার প্লেস করার সময় সার্ভারে যাচাই হয়।
            </p>
          </div>

          {/* Coupon apply / remove (server-validated via check_coupon RPC) */}
          <div className="mt-4 rounded-md border bg-muted/30 p-3">
            <Label htmlFor="coupon-code" className="text-xs font-bold uppercase tracking-wider">
              Coupon code
            </Label>
            <div className="mt-1.5 flex gap-2">
              <Input
                id="coupon-code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="e.g. WELCOME15"
                className="h-9 uppercase"
                maxLength={30}
                disabled={!!appliedCoupon}
              />
              {appliedCoupon ? (
                <Button type="button" variant="outline" className="h-9 uppercase" onClick={removeCoupon}>
                  Remove
                </Button>
              ) : (
                <Button type="button" variant="secondary" className="h-9 uppercase" disabled={couponBusy} onClick={() => void applyCoupon()}>
                  {couponBusy ? "…" : "Apply"}
                </Button>
              )}
            </div>
            {appliedCoupon && (
              <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">
                ✓ {appliedCoupon.code} applied — আপনি সাশ্রয় করছেন {taka(appliedCoupon.discount)}
              </p>
            )}
          </div>

          <p className="mt-4 rounded-md bg-secondary p-3 text-xs">Payment: Cash on Delivery</p>
          <Button type="submit" size="lg" className="mt-4 w-full uppercase" disabled={busy}>
            {busy ? "Placing order…" : `Confirm order · ${taka(displayTotal)}`}
          </Button>
        </aside>
      </form>
    </StoreLayout>
  );
}

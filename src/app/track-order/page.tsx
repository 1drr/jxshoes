"use client";

import { useEffect, useState, type FormEvent } from "react";
import { PackageSearch, RefreshCw, Truck } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

type Result = { order_number: number; status: string; placed_at: string };
const steps = ["pending", "confirmed", "shipped", "delivered"];
const labels: Record<string, string> = {
  pending: "Pending confirmation",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function TrackOrderPage() {
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [verified, setVerified] = useState<{ number: number; phone: string } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!verified) return;
    const timer = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const { data } = await supabase.rpc("track_order", {
        _order_number: verified.number,
        _phone: verified.phone,
      });
      if (data?.[0]) setResult(data[0]);
    }, 30000);
    return () => clearInterval(timer);
  }, [verified]);

  const lookup = async (event?: FormEvent) => {
    event?.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    setVerified(null);
    try {
      const orderNumber = Number(number.trim().replace(/^#/, ""));
      if (!Number.isSafeInteger(orderNumber) || orderNumber <= 0) {
        setError("Enter a valid order number.");
        return;
      }
      const { data, error: lookupError } = await supabase.rpc("track_order", {
        _order_number: orderNumber,
        _phone: phone.trim(),
      });
      if (lookupError) {
        setError("Order tracking is unavailable right now. Please try again.");
        return;
      }
      if (!data?.[0]) {
        setError("No matching order found. Check your order number and the phone number used at checkout.");
        return;
      }
      setResult(data[0]);
      setVerified({ number: orderNumber, phone: phone.trim() });
    } catch {
      setError("Unable to check your order. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <StoreLayout>
      <section className="mx-auto max-w-2xl px-4 py-12 md:py-20">
        <PackageSearch className="size-9 text-primary" />
        <h1 className="mt-4 text-5xl font-bold uppercase">Track your order</h1>
        <form onSubmit={lookup} className="mt-8 space-y-5">
          <div>
            <Label htmlFor="order-number">Order number</Label>
            <Input
              id="order-number"
              autoComplete="off"
              inputMode="numeric"
              placeholder="e.g. 1001"
              required
              value={number}
              onChange={(e) => setNumber(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="tracking-phone">Phone number</Label>
            <Input
              id="tracking-phone"
              type="tel"
              autoComplete="tel"
              maxLength={30}
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={busy}>
            <PackageSearch />
            {busy ? "Checking…" : "Track order"}
          </Button>
        </form>
        {error && (
          <p role="alert" className="mt-6 text-sm text-destructive">
            {error}
          </p>
        )}
        {result && (
          <div className="mt-10 border-t pt-6" aria-live="polite">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-3xl font-bold">Order #{result.order_number}</h2>
              <Button
                variant="outline"
                size="icon"
                aria-label="Refresh delivery status"
                title="Refresh delivery status"
                onClick={() => lookup()}
                disabled={busy}
              >
                <RefreshCw />
              </Button>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Placed{" "}
              {new Date(result.placed_at).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <p
              className={`mt-5 flex items-center gap-2 font-semibold ${
                result.status === "cancelled" ? "text-destructive" : "text-primary"
              }`}
            >
              <Truck className="size-5" />
              {labels[result.status] ?? result.status}
            </p>
            {result.status !== "cancelled" && (
              <ol className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {steps.map((step, index) => (
                  <li
                    key={step}
                    className={`border-t-4 pt-3 text-sm ${
                      index <= steps.indexOf(result.status)
                        ? "border-primary text-primary"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {labels[step]}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </section>
    </StoreLayout>
  );
}

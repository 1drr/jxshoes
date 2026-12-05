"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Printer, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { taka, settingsQuery } from "@/lib/store";
import {
  DEFAULT_BRAND_NAME,
  DEFAULT_CONTACT_EMAIL,
  DEFAULT_HOTLINE,
  DEFAULT_TAGLINE,
  siteUrl,
} from "@/lib/brand-defaults";

function InvoicePrintContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  const { data: order, isLoading } = useQuery({
    queryKey: ["admin-invoice-order", id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase.from("orders").select("*").eq("id", id).single();
      if (error) throw error;

      const { data: items } = await supabase.from("order_items").select("*").eq("order_id", id);
      return { ...data, items: items || [] };
    },
  });

  // Admin-side settings read — brand block, contact line & signature come from the panel.
  const { data: settings } = useQuery(settingsQuery);
  const brandName = settings?.brand_name?.trim() || DEFAULT_BRAND_NAME;
  const brandLine = settings?.tagline?.trim() || DEFAULT_TAGLINE;
  const invoiceAddress = settings?.shop_address?.trim() || "";
  const hotline = settings?.hotline_phone?.trim() || DEFAULT_HOTLINE;
  const contactEmail = settings?.contact_email?.trim() || DEFAULT_CONTACT_EMAIL;
  const signatureUrl = settings?.invoice_signature_url?.trim() || "";
  const siteDomain = siteUrl().replace(/^https?:\/\//, "");
  const contactLine = [
    invoiceAddress,
    hotline ? `Helpline: ${hotline}` : "",
    contactEmail,
  ]
    .filter(Boolean)
    .join(" · ");

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm">Preparing official invoice...</span>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-8 text-center">
        <p className="text-base text-muted-foreground">Order not found.</p>
        <Button onClick={() => router.push("/admin/orders")} className="mt-4">
          Return to Orders
        </Button>
      </div>
    );
  }

  const isPaid = order.payment_status === "verified";
  const codPayable = isPaid
    ? Number(order.total) - Number(order.delivery_charge)
    : Number(order.total);

  return (
    <div className="min-h-screen bg-muted/40 p-4 md:p-8 flex flex-col items-center">
      {/* Top Floating Action Bar */}
      <div className="w-full max-w-[210mm] flex items-center justify-between mb-4 print:hidden">
        <Button variant="outline" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 size-4" /> Back to Dashboard
        </Button>
        <Button onClick={handlePrint} className="uppercase tracking-wider">
          <Printer className="mr-2 size-4" /> Print / Save PDF
        </Button>
      </div>

      {/* A4 Sheet Container */}
      <div className="w-full max-w-[210mm] min-h-[297mm] bg-card text-foreground shadow-xl border p-4 sm:p-8 md:p-12 relative flex flex-col justify-between print:shadow-none print:border-none print:p-0 print:max-w-none print:w-full">
        <div>
          {/* Brand Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b-2 border-primary pb-6">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src={settings?.logo_url?.trim() || "/brand/logo-wide-dark.png"}
                  alt={brandName}
                  className="h-12 w-auto object-contain"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = "none";
                  }}
                />
                <span className="font-display text-4xl font-bold tracking-[0.2em] text-primary">
                  {brandName}
                </span>
              </div>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary/80">
                {brandLine}
              </p>
              {contactLine && (
                <p className="text-[11px] text-muted-foreground mt-0.5">{contactLine}</p>
              )}
            </div>

            <div className="sm:text-right">
              <span className="inline-block rounded-md bg-primary px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary-foreground">
                Official Tax Invoice
              </span>
              <p className="mt-2 font-display text-3xl font-bold text-foreground">
                INV-{order.order_number}
              </p>
              <p className="text-xs text-muted-foreground">
                Date: <strong>{new Date(order.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</strong>
              </p>
            </div>
          </div>

          {/* Customer & Delivery details */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 bg-accent/30 rounded-lg p-5 border">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Customer &amp; Shipping Information:
              </p>
              <p className="mt-1 font-bold text-base text-foreground">{order.customer_name}</p>
              <p className="text-xs font-semibold text-primary">{order.phone}</p>
              {order.customer_email && (
                <p className="text-xs text-muted-foreground">{order.customer_email}</p>
              )}
              <p className="text-xs text-foreground/80 mt-1 leading-relaxed">
                {order.address}, {order.area}
              </p>
              <p className="text-xs font-semibold text-foreground/90 mt-0.5">
                Zone: {order.inside_dhaka ? "Inside Dhaka Metro" : "Outside Dhaka District"} ({taka(order.delivery_charge)})
              </p>
            </div>

            <div className="sm:text-right flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Payment Status:
                </p>
                <div className="mt-2 flex flex-col sm:items-end gap-1">
                  <span
                    className={`inline-block rounded px-2.5 py-0.5 text-xs font-bold uppercase ${
                      isPaid
                        ? "bg-emerald-600 text-white"
                        : "bg-amber-600 text-white"
                    }`}
                  >
                    {isPaid ? "Delivery Fee Verified (bKash)" : "Cash On Delivery (COD)"}
                  </span>
                  {order.payment_sender && (
                    <p className="text-[11px] text-muted-foreground">
                      bKash Sender: <strong>{order.payment_sender}</strong>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t sm:border-t-0 sm:pt-0">
                <p className="text-[11px] text-muted-foreground">Tracking ID:</p>
                <p className="font-mono text-sm font-bold tracking-widest text-primary">
                  {`${brandName}-${order.order_number}`}
                </p>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="mt-6 overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-xs">
              <thead className="bg-primary text-primary-foreground font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3 w-12 text-center">#</th>
                  <th className="p-3">Item Description</th>
                  <th className="p-3 text-center">Size</th>
                  <th className="p-3 text-center">Color</th>
                  <th className="p-3 text-center">Qty</th>
                  <th className="p-3 text-right">Unit Price</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {order.items?.map((it: any, idx: number) => (
                  <tr key={it.id || idx}>
                    <td className="p-3 text-center font-bold text-muted-foreground">{idx + 1}</td>
                    <td className="p-3 font-bold text-foreground text-sm">{it.product_name}</td>
                    <td className="p-3 text-center font-bold">
                      <span className="rounded bg-muted px-2 py-0.5">{it.size}</span>
                    </td>
                    <td className="p-3 text-center text-muted-foreground">{it.color || "Standard"}</td>
                    <td className="p-3 text-center font-bold">{it.quantity}</td>
                    <td className="p-3 text-right">{taka(it.unit_price)}</td>
                    <td className="p-3 text-right font-bold text-sm">
                      {taka(Number(it.unit_price) * it.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Financial Breakdown */}
          <div className="mt-6 flex flex-col sm:flex-row justify-between gap-6 items-start">
            <div className="max-w-md text-xs text-muted-foreground space-y-1.5 border rounded-lg p-4 bg-muted/20">
              <p className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                Return &amp; Customer Assurance:
              </p>
              <ul className="list-inside list-disc space-y-1 text-[11px] leading-relaxed">
                <li>Inspect outer sealed parcel upon delivery.</li>
                <li><strong>3-Day Size Exchange:</strong> Contact {hotline || "our support team"} with this receipt.</li>
              </ul>
            </div>

            <div className="w-full sm:w-72 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-semibold text-foreground">{taka(order.subtotal)}</span>
              </div>
              {Number(order.discount_amount ?? 0) > 0 && (
                <div className="flex justify-between py-1 border-b text-emerald-600 font-semibold">
                  <span>Discount {order.coupon_code ? `(${order.coupon_code})` : ""}</span>
                  <span>-{taka(Number(order.discount_amount))}</span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Delivery Charge</span>
                <span className="font-semibold text-foreground">{taka(order.delivery_charge)}</span>
              </div>
              {isPaid && (
                <div className="flex justify-between py-1 border-b text-emerald-600 font-semibold">
                  <span>Delivery Fee Paid (bKash)</span>
                  <span>-{taka(order.delivery_charge)}</span>
                </div>
              )}
              <div className="flex justify-between py-2 border-t-2 border-primary text-base font-bold text-primary">
                <span>{isPaid ? "Collect On Delivery" : "Grand Total"}</span>
                <span>{taka(codPayable)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-dashed">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-display text-xl font-bold tracking-wider text-primary">
                THANK YOU FOR SHOPPING WITH {brandName.toUpperCase()}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {siteDomain}
              </p>
            </div>
            <div className="text-center">
              {signatureUrl && (
                <img
                  src={signatureUrl}
                  alt="Authorized signature"
                  className="ml-auto mb-1 h-12 w-auto max-w-[160px] object-contain object-bottom"
                />
              )}
              <div className="w-40 border-b border-foreground/40 mb-1" />
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Authorized Signatory
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminInvoicePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading invoice...</div>}>
      <InvoicePrintContent />
    </Suspense>
  );
}

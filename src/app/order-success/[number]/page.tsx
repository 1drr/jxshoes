"use client";

import { use } from "react";
import Link from "next/link";
import { CheckCircle2, PackageCheck, Truck, ShieldCheck, ArrowRight, MessageCircle } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";
import { publicSettingsQuery } from "@/lib/store";
import { useQuery } from "@tanstack/react-query";

export default function OrderSuccessPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = use(params);
  const { data: settings } = useQuery(publicSettingsQuery);
  const whatsapp = settings?.whatsapp_number?.trim().replace(/[^\d]/g, "") || "";

  return (
    <StoreLayout>
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-accent text-primary">
          <CheckCircle2 className="size-10" strokeWidth={1.5} />
        </div>
        
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.3em] text-primary">
          Order Confirmed
        </p>
        <h1 className="mt-2 font-display text-4xl font-extrabold uppercase text-primary md:text-5xl">
          Thank you for choosing {DEFAULT_BRAND_NAME}
        </h1>
        <p className="mt-3 text-sm text-foreground/80 md:text-base">
          Your order has been recorded successfully. Our fulfillment team is preparing your package.
        </p>

        {/* Order Number Box */}
        <div className="mt-6 rounded-lg border bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Your Order Tracking Number
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-primary">
            #{number}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Please keep this number for courier tracking and customer support reference.
          </p>
        </div>

        {/* Next Steps Timeline */}
        <div className="mt-8 rounded-lg border bg-muted/40 p-6 text-left">
          <h3 className="text-sm font-bold uppercase tracking-wider text-primary">
            What Happens Next?
          </h3>
          <div className="mt-4 space-y-4 text-xs md:text-sm">
            <div className="flex items-start gap-3">
              <PackageCheck className="size-5 shrink-0 text-primary mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="font-semibold text-foreground">1. Order Processing & Verification</p>
                <p className="text-muted-foreground">
                  Our team confirms your bKash delivery fee and conducts a fabric quality inspection before packing.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Truck className="size-5 shrink-0 text-primary mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="font-semibold text-foreground">2. Courier Dispatch</p>
                <p className="text-muted-foreground">
                  Your parcel is handed over to our courier partner (1–2 days inside Dhaka, 2–4 days across Bangladesh).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <ShieldCheck className="size-5 shrink-0 text-primary mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="font-semibold text-foreground">3. Cash on Delivery at Your Door</p>
                <p className="text-muted-foreground">
                  Inspect your parcel and pay the remaining product total in cash directly to the delivery rider.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="uppercase tracking-wider">
            <Link href="/shop">
              Continue Shopping <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>

          <Button asChild size="lg" variant="outline" className="uppercase tracking-wider">
            <Link href="/track-order">Track This Order</Link>
          </Button>

          {whatsapp ? (
            <Button asChild size="lg" variant="secondary" className="uppercase tracking-wider">
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
                <MessageCircle className="mr-2 size-4" /> WhatsApp Support
              </a>
            </Button>
          ) : (
            <Button asChild size="lg" variant="secondary" className="uppercase tracking-wider">
              <Link href="/contact">Contact Support</Link>
            </Button>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}

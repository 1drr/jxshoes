import Link from "next/link";
import { RefreshCw, Truck, ShieldCheck, Clock, CheckCircle2, ArrowRight } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export const metadata = {
  title: `Shipping & Exchange Policy — ${DEFAULT_BRAND_NAME}`,
  description: "Learn about nationwide shipping timelines, bKash verification, and our 3-day size exchange guarantee.",
};

export default function ReturnsPage() {
  return (
    <StoreLayout>
      {/* 1. HERO HEADER */}
      <section className="bg-accent/30 py-12 md:py-16 border-b">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Customer Guarantee & Care
          </p>
          <h1 className="mt-3 font-display text-5xl font-extrabold uppercase tracking-tight text-primary md:text-6xl">
            Shipping & Exchanges
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-foreground/80 md:text-base">
            We want you to love what you wear. Here is our straightforward, transparent guide to shipping times,
            delivery charges, and our 3-day hassle-free size exchange guarantee.
          </p>
        </div>
      </section>

      {/* 2. THREE HIGHLIGHT TILES */}
      <section className="mx-auto max-w-5xl px-4 py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <div className="flex size-10 items-center justify-center rounded-md bg-accent text-primary">
              <Truck className="size-5" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 font-bold uppercase">Nationwide Shipping</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Dhaka city: 1–2 days (BDT 60). Outside Dhaka all 64 districts: 2–4 days (BDT 120).
            </p>
          </div>

          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <div className="flex size-10 items-center justify-center rounded-md bg-accent text-primary">
              <RefreshCw className="size-5" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 font-bold uppercase">3-Day Size Exchange</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Need a larger or smaller size? Notify us within 3 days of receiving your package.
            </p>
          </div>

          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <div className="flex size-10 items-center justify-center rounded-md bg-accent text-primary">
              <ShieldCheck className="size-5" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 font-bold uppercase">Doorstep Swap</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              The delivery rider hands over your replacement and takes back the previous piece right at your door.
            </p>
          </div>
        </div>
      </section>

      {/* 3. STEP BY STEP EXCHANGE GUIDE */}
      <section className="border-y bg-accent/10 py-16">
        <div className="mx-auto max-w-4xl px-4">
          <div className="text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
              Simple 3-Step Process
            </span>
            <h2 className="mt-2 text-3xl font-bold uppercase md:text-4xl">
              How To Request An Exchange
            </h2>
          </div>

          <div className="mt-12 space-y-6">
            <div className="flex items-start gap-5 rounded-lg border bg-card p-6 shadow-sm">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                1
              </span>
              <div>
                <h3 className="text-lg font-bold uppercase">Contact Us With Your Order Details</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Message us on WhatsApp or Facebook Messenger (links on our contact page) with your Order Number (#10XX) and specify which size you need (e.g., &ldquo;I have size 41, need 42&rdquo;).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-5 rounded-lg border bg-card p-6 shadow-sm">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                2
              </span>
              <div>
                <h3 className="text-lg font-bold uppercase">We Dispatch Your Replacement</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Our fulfillment center packages your desired size and hands it over to the courier for doorstep delivery.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-5 rounded-lg border bg-card p-6 shadow-sm">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                3
              </span>
              <div>
                <h3 className="text-lg font-bold uppercase">Simultaneous Doorstep Exchange</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  When the delivery rider arrives, simply hand over the original unworn shirt in its packaging and receive your fresh size. Standard return delivery fee applies for size changes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. EXCHANGE CONDITIONS & RULES */}
      <section className="mx-auto max-w-4xl px-4 py-16">
        <h2 className="text-2xl font-bold uppercase">Terms & Conditions For Exchanges</h2>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="size-5 shrink-0 text-primary mt-0.5" />
            <p>
              <strong className="text-foreground">Unused Condition:</strong> Garments must be unworn, unwashed, free of stains or perfumes, and in their original plastic packaging with tags attached.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="size-5 shrink-0 text-primary mt-0.5" />
            <p>
              <strong className="text-foreground">3-Day Window:</strong> Exchange requests must be submitted within 3 consecutive days after parcel tracking confirms delivery.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="size-5 shrink-0 text-primary mt-0.5" />
            <p>
              <strong className="text-foreground">Defective or Incorrect Items:</strong> If you receive an item with any manufacturing defect or wrong color/size sent by our mistake, {DEFAULT_BRAND_NAME} will cover 100% of all delivery charges to correct it.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-xl border bg-card p-8 shadow-sm md:flex-row">
          <div>
            <h3 className="font-display text-2xl font-bold uppercase">Need help with an ongoing order?</h3>
            <p className="text-xs text-muted-foreground">
              Our support representatives are standing by to assist you.
            </p>
          </div>
          <Button asChild className="uppercase tracking-wider">
            <Link href="/contact">
              Contact Support <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>
        </div>
      </section>
    </StoreLayout>
  );
}

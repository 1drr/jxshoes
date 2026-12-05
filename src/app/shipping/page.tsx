import Link from "next/link";
import { Truck, ShieldCheck, Clock, MapPin, AlertCircle, ArrowRight, Phone, RefreshCcw } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export const metadata = {
  title: `Shipping & Delivery Policy — ${DEFAULT_BRAND_NAME}`,
  description: "Comprehensive nationwide delivery timelines, charges, and process across all 64 districts in Bangladesh.",
};

export default function ShippingPolicyPage() {
  return (
    <StoreLayout>
      {/* Editorial Header */}
      <section className="border-b bg-accent/30 py-14 md:py-20">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Reliable Logistics
          </p>
          <h1 className="mt-3 font-display text-5xl font-extrabold uppercase leading-none tracking-tight text-primary md:text-7xl">
            Shipping &amp; Delivery
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-foreground/80 md:text-base">
            Safe, reliable doorstep delivery to every district, upazila, and corner of Bangladesh.
            Understand our delivery process, rates, timelines, and courier partnerships.
          </p>
        </div>
      </section>

      {/* Quick Summary Cards */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <div className="flex size-10 items-center justify-center rounded-md bg-accent text-primary">
              <MapPin className="size-5" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 text-lg font-bold uppercase">Inside Dhaka</h3>
            <p className="mt-1 font-display text-3xl font-bold text-primary">BDT 70</p>
            <p className="mt-2 text-xs text-muted-foreground">Home delivery within 24 to 48 hours.</p>
          </div>

          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <div className="flex size-10 items-center justify-center rounded-md bg-accent text-primary">
              <Truck className="size-5" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 text-lg font-bold uppercase">Outside Dhaka</h3>
            <p className="mt-1 font-display text-3xl font-bold text-primary">BDT 130</p>
            <p className="mt-2 text-xs text-muted-foreground">Doorstep delivery within 48 to 72 hours across 64 districts.</p>
          </div>

          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <div className="flex size-10 items-center justify-center rounded-md bg-accent text-primary">
              <Clock className="size-5" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 text-lg font-bold uppercase">Dispatch Speed</h3>
            <p className="mt-1 font-display text-3xl font-bold text-primary">Same Day</p>
            <p className="mt-2 text-xs text-muted-foreground">Orders confirmed before 2:00 PM are handed over to couriers the same day.</p>
          </div>

          <div className="rounded-lg border bg-card p-6 shadow-sm">
            <div className="flex size-10 items-center justify-center rounded-md bg-accent text-primary">
              <ShieldCheck className="size-5" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 text-lg font-bold uppercase">Parcel Safety</h3>
            <p className="mt-1 font-display text-3xl font-bold text-primary">100% Sealed</p>
            <p className="mt-2 text-xs text-muted-foreground">Tamper-evident waterproof packaging with clear invoice tags.</p>
          </div>
        </div>
      </section>

      {/* Detailed Policy Content */}
      <section className="mx-auto max-w-4xl px-4 pb-20">
        <div className="space-y-12">
          {/* Section 1 */}
          <div className="rounded-xl border bg-card p-6 md:p-8 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                1
              </span>
              <h2 className="text-xl font-bold uppercase md:text-2xl">
                Delivery Timelines &amp; Coverage
              </h2>
            </div>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-foreground/80 md:text-base">
              <p>
                {DEFAULT_BRAND_NAME} delivers to all 64 administrative districts in Bangladesh. We partner with premier
                logistics networks including <strong>Steadfast Courier</strong>, <strong>Pathao</strong>, and <strong>RedX</strong> to ensure consistent tracking and timely handoffs.
              </p>
              <ul className="list-inside list-disc space-y-2 text-muted-foreground">
                <li>
                  <strong>Dhaka Metro (Inside Dhaka):</strong> Delivered within <strong>24 to 48 hours</strong> from confirmation.
                </li>
                <li>
                  <strong>Dhaka Suburbs (Savar, Gazipur, Keraniganj, Narayanganj):</strong> Delivered within <strong>24 to 48 hours</strong>.
                </li>
                <li>
                  <strong>All Other 63 Districts (Outside Dhaka):</strong> Delivered within <strong>48 to 72 hours</strong> directly to your home or office address.
                </li>
              </ul>
              <p className="text-xs text-muted-foreground">
                * Note: Delivery times may occasionally be extended during Eid rush periods, adverse weather conditions, or public holidays.
              </p>
            </div>
          </div>

          {/* Section 2 */}
          <div className="rounded-xl border bg-card p-6 md:p-8 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                2
              </span>
              <h2 className="text-xl font-bold uppercase md:text-2xl">
                Advance Delivery Fee Policy (bKash)
              </h2>
            </div>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-foreground/80 md:text-base">
              <div className="rounded-md border border-primary/20 bg-accent/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Why do we require an advance delivery charge?
                </p>
                <p className="mt-1 text-sm text-foreground/90">
                  To protect our genuine customers and prevent fake automated bookings, we request customers to send the delivery charge (BDT 70 inside Dhaka / BDT 130 outside Dhaka) via bKash &quot;Send Money&quot;. The entire product value is paid in Cash on Delivery (COD) when you receive the parcel.
                </p>
              </div>
              <p>
                After placing your order, you will be redirected to the secure payment screen with our official bKash personal number. Once you send the delivery charge, simply submit the last 4 digits or sender number. Our team will verify and immediately dispatch your order.
              </p>
            </div>
          </div>

          {/* Section 3 */}
          <div className="rounded-xl border bg-card p-6 md:p-8 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                3
              </span>
              <h2 className="text-xl font-bold uppercase md:text-2xl">
                Order Tracking &amp; Delivery Inspection
              </h2>
            </div>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-foreground/80 md:text-base">
              <p>
                Every parcel comes with a unique 6-digit order number (e.g. <code>#100234</code>). You can track live dispatch status at any time by visiting our dedicated <Link href="/track-order" className="font-semibold text-primary underline">Track Order</Link> page.
              </p>
              <div className="flex items-start gap-3 rounded-lg bg-muted p-4 text-xs md:text-sm">
                <AlertCircle className="size-5 shrink-0 text-primary" strokeWidth={1.5} />
                <p>
                  <strong>Parcel Receiving Guideline:</strong> We encourage customers to inspect the outer seal before accepting the delivery. If the packaging appears visibly opened or torn, please contact us immediately before paying the rider.
                </p>
              </div>
            </div>
          </div>

          {/* Section 4 */}
          <div className="rounded-xl border bg-card p-6 md:p-8 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                4
              </span>
              <h2 className="text-xl font-bold uppercase md:text-2xl">
                Size Exchange &amp; Damaged Product Guarantee
              </h2>
            </div>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-foreground/80 md:text-base">
              <p>
                If the size you ordered doesn&apos;t fit as expected, don&apos;t worry! {DEFAULT_BRAND_NAME} provides an effortless <strong>3-Day Size Exchange Guarantee</strong>.
              </p>
              <p>
                Simply reach out via WhatsApp or phone with your order number. We will dispatch the replacement size and arrange for the courier to swap the item at your doorstep. Review our complete <Link href="/returns" className="font-semibold text-primary underline">Return &amp; Exchange Policy</Link> for details.
              </p>
            </div>
          </div>
        </div>

        {/* CTA Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-xl bg-primary p-8 text-primary-foreground md:flex-row md:p-10">
          <div>
            <h3 className="font-display text-2xl font-bold uppercase md:text-3xl">
              Have a question about your shipment?
            </h3>
            <p className="mt-1 text-sm text-primary-foreground/80">
              Our customer happiness team is ready to assist you every day from 10:00 AM to 10:00 PM.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary" className="uppercase tracking-wider">
              <Link href="/track-order">Track My Order</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 uppercase tracking-wider">
              <Link href="/contact">Contact Support</Link>
            </Button>
          </div>
        </div>
      </section>
    </StoreLayout>
  );
}

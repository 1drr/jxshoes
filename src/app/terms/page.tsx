import Link from "next/link";
import { StoreLayout } from "@/components/store/StoreLayout";
import { DEFAULT_BRAND_NAME, DEFAULT_CONTACT_EMAIL } from "@/lib/brand-defaults";

export const metadata = {
  title: `Terms of Service — ${DEFAULT_BRAND_NAME}`,
  description: `Terms and conditions governing purchases, delivery, and customer services at ${DEFAULT_BRAND_NAME}.`,
};

export default function TermsPage() {
  return (
    <StoreLayout>
      {/* 1. HERO HEADER */}
      <section className="bg-accent/30 py-12 md:py-16 border-b">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Legal & Governance
          </p>
          <h1 className="mt-3 font-display text-5xl font-extrabold uppercase tracking-tight text-primary md:text-6xl">
            Terms of Service
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-foreground/80 md:text-base">
            Please read these terms and conditions carefully before placing an order on {DEFAULT_BRAND_NAME}.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Effective Date: October 2026
          </p>
        </div>
      </section>

      {/* 2. TERMS CONTENT */}
      <section className="mx-auto max-w-4xl px-4 py-12 md:py-16">
        <div className="space-y-10 text-sm leading-relaxed text-muted-foreground">
          
          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">1. Overview & Acceptance</h2>
            <p className="mt-2">
              By accessing our website and placing an order with {DEFAULT_BRAND_NAME} (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;),
              you agree to be bound by the following terms, conditions, and store policies. These terms apply to all shoppers,
              guest checkouts, and visitors across Bangladesh.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">2. Products & Pricing Integrity</h2>
            <p className="mt-2">
              All prices displayed on {DEFAULT_BRAND_NAME} are in Bangladeshi Taka (BDT). We take great care to ensure accurate representations
              of garment fabrics, colors, and cuts. Because screens and monitor calibrations vary, slight color tone nuances may occur.
            </p>
            <p className="mt-2">
              All checkout orders go through our secure server-side price verification system to guarantee that displayed prices
              and active discounts are authentic and mathematically validated at the moment of order placement.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">3. Order Confirmation & bKash Advance</h2>
            <p className="mt-2">
              To minimize fictitious or uncollected deliveries, orders are confirmed upon receipt of the nominal delivery fee
              (BDT 60 within Dhaka or BDT 120 outside Dhaka) sent via bKash. The remaining balance for your clothing items is payable
              in Cash on Delivery (COD) upon physical receipt of the parcel.
            </p>
            <p className="mt-2">
              If the delivery advance is not submitted within 24 hours of order placement, {DEFAULT_BRAND_NAME} reserves the right to release
              the reserved inventory back into public stock.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">4. Shipping & Logistics</h2>
            <p className="mt-2">
              Standard delivery takes 1–2 business days within Dhaka metropolitan areas and 2–4 business days across all 64
              districts. {DEFAULT_BRAND_NAME} partners with reputable national courier networks (such as Steadfast and Pathao). While we strive
              for punctual delivery, transit schedules may rarely be impacted by adverse weather, natural disruptions, or national holidays.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">5. Returns & Size Exchanges</h2>
            <p className="mt-2">
              Customers are entitled to request a size exchange within three (3) calendar days following documented delivery.
              Garments must remain unused, unwashed, unaltered, and with original retail tags intact. Please consult our full{" "}
              <Link href="/returns" className="text-primary underline">
                Shipping & Exchange Policy
              </Link>{" "}
              for procedural guidelines.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">6. Privacy & Cookie Compliance</h2>
            <p className="mt-2">
              Your personal information, phone number, and delivery address are protected in accordance with our{" "}
              <Link href="/privacy" className="text-primary underline font-medium">
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link href="/cookies" className="text-primary underline font-medium">
                Cookie Policy
              </Link>
              . We never sell, rent, or trade customer contact details with third-party marketing companies.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">7. Intellectual Property</h2>
            <p className="mt-2">
              All brand assets, photography, website styling, text content, logos, and creative media are the exclusive property
              of {DEFAULT_BRAND_NAME}. Unauthorized reproduction, scraping, or commercial exploitation without prior written consent is strictly prohibited.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">8. Governing Law & Jurisdiction</h2>
            <p className="mt-2">
              These terms and conditions are governed by and construed in accordance with the laws of the People&apos;s Republic of Bangladesh, including applicable Digital Commerce Directives. Any disputes arising in connection with orders placed on {DEFAULT_BRAND_NAME} shall be subject to the exclusive jurisdiction of the competent courts in Dhaka, Bangladesh.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">9. Contact Information</h2>
            <p className="mt-2">
              Questions regarding these Terms of Service may be directed to our customer support desk:
            </p>
            <div className="mt-3 rounded-lg border bg-accent/20 p-4 text-xs text-foreground">
              <p><strong>{DEFAULT_BRAND_NAME} Customer Support</strong></p>
              {DEFAULT_CONTACT_EMAIL && (
                <p>Email: <a href={`mailto:${DEFAULT_CONTACT_EMAIL}`} className="text-primary underline">{DEFAULT_CONTACT_EMAIL}</a></p>
              )}
              <p className="mt-1">Reach us any time via the <Link href="/contact" className="text-primary underline">contact page</Link> — current phone, WhatsApp and business hours are listed there.</p>
            </div>
          </div>

        </div>
      </section>
    </StoreLayout>
  );
}

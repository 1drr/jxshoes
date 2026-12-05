import Link from "next/link";
import { ShieldCheck, Lock, EyeOff, BellRing, Cookie } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { DEFAULT_BRAND_NAME, DEFAULT_CONTACT_EMAIL } from "@/lib/brand-defaults";

export const metadata = {
  title: `Privacy Policy — ${DEFAULT_BRAND_NAME}`,
  description: `Learn how ${DEFAULT_BRAND_NAME} safeguards your personal information, contact numbers, and browsing data.`,
};

export default function PrivacyPage() {
  return (
    <StoreLayout>
      {/* 1. HERO HEADER */}
      <section className="bg-accent/30 py-12 md:py-16 border-b">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Security & Trust
          </p>
          <h1 className="mt-3 font-display text-5xl font-extrabold uppercase tracking-tight text-primary md:text-6xl">
            Privacy Policy
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-foreground/80 md:text-base">
            Your trust is our utmost priority. We believe in clear, transparent data practices with zero hidden agendas.
          </p>
        </div>
      </section>

      {/* 2. BODY CONTENT */}
      <section className="mx-auto max-w-4xl px-4 py-12 md:py-16">
        <div className="space-y-10 text-sm leading-relaxed text-muted-foreground">
          
          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">1. Information We Collect</h2>
            <p className="mt-2">
              When you purchase or interact with {DEFAULT_BRAND_NAME}, we collect only the necessary details required to deliver your parcel and communicate transaction progress:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              <li><strong>Contact Information:</strong> Full Name, active Bangladeshi phone number, and delivery address.</li>
              <li><strong>Optional Details:</strong> Email address (for receiving digital receipts) and special delivery instructions.</li>
              <li><strong>Payment Verification:</strong> The bKash sender number used to verify the advance delivery charge.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">2. How We Use Your Information</h2>
            <p className="mt-2">
              We strictly utilize your data for logistical and customer service purposes:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              <li>Printing courier airway bills and routing deliveries across Bangladesh.</li>
              <li>Dispatching automated SMS notifications and digital invoice emails.</li>
              <li>Verifying bKash advance delivery fee payments to eliminate fake orders.</li>
              <li>Assisting you with size exchanges, customer inquiries, or refunds.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">3. Meta (Facebook) Pixel & Analytics</h2>
            <p className="mt-2">
              We use the Meta Pixel on our website to measure the effectiveness of our social media advertisements. The Pixel collects anonymous behavioral data such as:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              <li>Pages viewed and products browsed.</li>
              <li>Items added to cart and checkout initiation values.</li>
              <li>Completed purchase totals and currency (BDT).</li>
            </ul>
            <p className="mt-2">
              The Meta Pixel <strong>never</strong> transmits your personal home address, recipient phone number, or private credentials to third parties. For a detailed list of all cookies and tracking mechanisms we utilize, please review our comprehensive{" "}
              <Link href="/cookies" className="text-primary font-medium underline">
                Cookie Policy
              </Link>
              .
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">4. Cookies & Local Storage</h2>
            <p className="mt-2">
              We employ browser cookies and local storage to preserve your cart contents, remember your sizing preferences, and ensure seamless checkout navigation. You can manage, block, or inspect these settings at any time via our{" "}
              <Link href="/cookies" className="text-primary font-medium underline">
                Cookie Policy & Management Guide
              </Link>
              .
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">5. Strict No-Spam & No-Resale Policy</h2>
            <p className="mt-2">
              We hold a zero-tolerance policy against marketing spam and data brokerages. {DEFAULT_BRAND_NAME} will <strong>never</strong> sell, lease, rent, or trade your phone number, email address, or shipping location to any third-party marketing agency or lead aggregator.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">6. Data Retention & Security</h2>
            <p className="mt-2">
              Order and customer tracking records are stored within secure, encrypted cloud databases adhering to strict Row Level Security (RLS) standards. Order history is accessible only through verified order tracking tokens or authenticated administrative accounts.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">7. Contacting Us Regarding Your Data</h2>
            <p className="mt-2">
              If you have any questions regarding your data, wish to review past order records, or request deletion of historical records, please contact our privacy compliance desk at:
            </p>
            <p className="mt-2">
              {DEFAULT_CONTACT_EMAIL && (
                <>
                  <strong>Email:</strong> <a href={`mailto:${DEFAULT_CONTACT_EMAIL}`} className="text-primary underline">{DEFAULT_CONTACT_EMAIL}</a>
                  <br />
                </>
              )}
              Reach us via the <Link href="/contact" className="text-primary underline">contact page</Link> for any privacy request.
            </p>
          </div>

        </div>
      </section>
    </StoreLayout>
  );
}

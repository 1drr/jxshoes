import Link from "next/link";
import { Cookie, ShieldCheck, CheckCircle2, Sliders, Database, EyeOff } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { DEFAULT_BRAND_NAME, DEFAULT_CONTACT_EMAIL, DEFAULT_HOTLINE } from "@/lib/brand-defaults";

const contactEmailLine: string = DEFAULT_CONTACT_EMAIL;
const contactHotline: string = DEFAULT_HOTLINE;

export const metadata = {
  title: `Cookie Policy — ${DEFAULT_BRAND_NAME}`,
  description: `Learn how ${DEFAULT_BRAND_NAME} uses cookies and local storage to provide a seamless shopping experience.`,
};

export default function CookiesPage() {
  return (
    <StoreLayout>
      {/* 1. HERO HEADER */}
      <section className="bg-accent/30 py-12 md:py-16 border-b">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Transparency & Consent
          </p>
          <h1 className="mt-3 font-display text-5xl font-extrabold uppercase tracking-tight text-primary md:text-6xl">
            Cookie Policy
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-foreground/80 md:text-base">
            We value your digital privacy. This policy explains what cookies and local storage technologies we use, why we use them, and how you have full control over your data.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Last Updated: October 2026
          </p>
        </div>
      </section>

      {/* 2. BODY CONTENT */}
      <section className="mx-auto max-w-4xl px-4 py-12 md:py-16">
        <div className="space-y-12 text-sm leading-relaxed text-muted-foreground">
          
          {/* Section 1 */}
          <div>
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                <Cookie className="size-5" />
              </div>
              <h2 className="text-xl font-bold uppercase text-foreground">1. What Are Cookies & Local Storage?</h2>
            </div>
            <p className="mt-3">
              Cookies are small data files deposited on your device (computer, tablet, or smartphone) by websites you visit. Similar technologies like <strong>Local Storage</strong> and <strong>Session Storage</strong> allow modern web applications to temporarily remember information directly in your browser without slowing down page load times.
            </p>
            <p className="mt-2">
              At {DEFAULT_BRAND_NAME} (<Link href="/" className="text-primary underline">{DEFAULT_BRAND_NAME}</Link>), these technologies ensure essential e-commerce functions operate seamlessly—such as keeping your selected shoe sizes in your shopping cart while you browse other categories.
            </p>
          </div>

          {/* Section 2 */}
          <div>
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                <Sliders className="size-5" />
              </div>
              <h2 className="text-xl font-bold uppercase text-foreground">2. Categories of Cookies We Use</h2>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border bg-card p-5 text-card-foreground">
                <div className="flex items-center gap-2 font-semibold text-primary">
                  <CheckCircle2 className="size-4" />
                  <span>Strictly Necessary (Always Active)</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Essential for website functionality. Powers your shopping bag, handles guest checkout requests, and maintains administrative security. The website cannot function properly without these.
                </p>
              </div>

              <div className="rounded-lg border bg-card p-5 text-card-foreground">
                <div className="flex items-center gap-2 font-semibold text-primary">
                  <Database className="size-4" />
                  <span>Functional & Preferences</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Remembers your shopping preferences, such as selected clothing sizes, previously tracked order numbers, and dashboard layout states for a smoother browsing experience.
                </p>
              </div>

              <div className="rounded-lg border bg-card p-5 text-card-foreground">
                <div className="flex items-center gap-2 font-semibold text-primary">
                  <ShieldCheck className="size-4" />
                  <span>Performance & Analytics</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Provides anonymous aggregate traffic insights (e.g. Core Web Vitals, page load speeds, and error diagnostics) to help us optimize server response times across Bangladesh.
                </p>
              </div>

              <div className="rounded-lg border bg-card p-5 text-card-foreground">
                <div className="flex items-center gap-2 font-semibold text-primary">
                  <EyeOff className="size-4" />
                  <span>Marketing & Pixel Attribution</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Measures the effectiveness of our social campaigns via Meta (Facebook) Pixel. It never transmits private home addresses or phone numbers to third parties.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">3. Cookie & Storage Inventory</h2>
            <p className="mt-2">
              Below is an itemized breakdown of the primary cookies and local storage tokens utilized on {DEFAULT_BRAND_NAME}:
            </p>
            <div className="mt-4 overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-muted/60 text-foreground font-semibold">
                  <tr>
                    <th className="p-3">Identifier</th>
                    <th className="p-3">Type / Storage</th>
                    <th className="p-3">Provider</th>
                    <th className="p-3">Purpose</th>
                    <th className="p-3">Lifespan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="p-3 font-mono font-medium text-foreground">jxshoes_cart</td>
                    <td className="p-3">Local Storage</td>
                    <td className="p-3">{DEFAULT_BRAND_NAME}</td>
                    <td className="p-3">Preserves your shopping bag items, chosen color, and size variants across visits.</td>
                    <td className="p-3">Persistent (until cleared)</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-medium text-foreground">jxshoes_cookie_consent</td>
                    <td className="p-3">Local Storage</td>
                    <td className="p-3">{DEFAULT_BRAND_NAME}</td>
                    <td className="p-3">Stores your cookie preferences and consent acknowledgment.</td>
                    <td className="p-3">1 Year</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-medium text-foreground">sidebar_state</td>
                    <td className="p-3">Cookie</td>
                    <td className="p-3">{DEFAULT_BRAND_NAME}</td>
                    <td className="p-3">Maintains navigation sidebar collapsed/expanded state.</td>
                    <td className="p-3">7 Days</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-medium text-foreground">sb-auth-token</td>
                    <td className="p-3">Local Storage / Cookie</td>
                    <td className="p-3">Cloudflare D1</td>
                    <td className="p-3">Secures encrypted session tokens for authenticated administrative users.</td>
                    <td className="p-3">Session / Refresh Token</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-medium text-foreground">_fbp / Meta Pixel</td>
                    <td className="p-3">Cookie</td>
                    <td className="p-3">Meta Platforms</td>
                    <td className="p-3">Measures campaign conversions (e.g. checkout initiation and completed purchases).</td>
                    <td className="p-3">90 Days</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4 */}
          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">4. Managing Your Cookie Preferences</h2>
            <p className="mt-2">
              You maintain total control over your device&apos;s cookies and local storage. You can block, restrict, or clear them anytime using your browser&apos;s built-in privacy settings:
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Google Chrome:</strong> Settings &rarr; Privacy and security &rarr; Third-party cookies &rarr; Clear browsing data.
              </li>
              <li>
                <strong>Apple Safari (iOS / macOS):</strong> Settings &rarr; Safari &rarr; Privacy & Security &rarr; Block All Cookies.
              </li>
              <li>
                <strong>Mozilla Firefox:</strong> Settings &rarr; Privacy & Security &rarr; Enhanced Tracking Protection.
              </li>
              <li>
                <strong>Microsoft Edge:</strong> Settings &rarr; Cookies and site permissions &rarr; Manage and delete cookies.
              </li>
            </ul>
            <p className="mt-3 text-xs italic text-muted-foreground">
              Please note: Disabling strictly necessary storage may prevent the shopping cart from retaining your selected items during checkout.
            </p>
          </div>

          {/* Section 5 */}
          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">5. Relationship to Our Privacy Policy</h2>
            <p className="mt-2">
              This Cookie Policy forms an integral part of our overarching{" "}
              <Link href="/privacy" className="text-primary underline font-medium">
                Privacy Policy
              </Link>
              . For detailed information regarding how we handle delivery addresses, phone numbers, and bKash transaction verifications, please review our full Privacy Policy.
            </p>
          </div>

          {/* Section 6 */}
          <div>
            <h2 className="text-xl font-bold uppercase text-foreground">6. Inquiries & Data Support Desk</h2>
            <p className="mt-2">
              If you have any questions or require assistance managing your cookie preferences on {DEFAULT_BRAND_NAME}, reach out to our team:
            </p>
            <div className="mt-3 rounded-lg border bg-accent/20 p-4 text-xs text-foreground">
              <p><strong>{DEFAULT_BRAND_NAME} Privacy & Compliance</strong></p>
              {contactEmailLine && (
                <p className="mt-1">Email: <a href={`mailto:${contactEmailLine}`} className="text-primary underline">{contactEmailLine}</a></p>
              )}
              {contactHotline && (
                <p className="mt-1">Phone: <a href={`tel:${contactHotline.replace(/[^\d+]/g, "")}`} className="text-primary underline">{contactHotline}</a></p>
              )}
            </div>
          </div>

        </div>
      </section>
    </StoreLayout>
  );
}

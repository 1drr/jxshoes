import Link from "next/link";
import { Ruler, Sparkles, CheckCircle2, ArrowRight } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { HENLEY_CHART, POLO_CHART, TEE_CHART } from "@/lib/size-charts";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export const metadata = {
  title: `Size Guide & Fit Chart — ${DEFAULT_BRAND_NAME}`,
  description: "Find your ideal fit with our exact measurements in inches and cm for T-Shirts, Polos, and Henleys.",
};


export default function SizeGuidePage() {
  return (
    <StoreLayout>
      {/* Editorial Header */}
      <section className="border-b bg-accent/30 py-14 md:py-20">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Precision Tailoring
          </p>
          <h1 className="mt-3 font-display text-5xl font-extrabold uppercase leading-none tracking-tight text-primary md:text-7xl">
            Size &amp; Fit Guide
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-foreground/80 md:text-base">
            Every {DEFAULT_BRAND_NAME} pair is sized to an authentic Bangladeshi regular comfort fit.
            Measure your favorite tee and match the chart below to pick your accurate size.
          </p>
        </div>
      </section>

      {/* Measurement Tips Banner */}
      <section className="mx-auto max-w-5xl px-4 py-12">
        <div className="rounded-xl border bg-card p-6 md:p-8 shadow-sm">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                <Ruler className="size-6" strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="text-xl font-bold uppercase md:text-2xl">
                  How to Measure Accurately
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Follow these 3 simple steps before making your selection:
                </p>
              </div>
            </div>
            <div className="rounded-md border bg-muted/50 px-4 py-2 text-xs font-semibold uppercase text-primary">
              All measurements in Inches
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3 border-t pt-6">
            <div className="space-y-1">
              <p className="font-semibold text-primary">1. Chest (Around)</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Place measuring tape under your armpits and measure around the fullest part of your chest. Keep tape flat and comfortable.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-primary">2. Body Length</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Measure from the highest point of the shoulder seam straight down to the bottom hemline.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-primary">3. Shoulder Width</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Measure straight across the back from the tip of one shoulder seam to the tip of the other.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tables Section */}
      <section className="mx-auto max-w-5xl px-4 pb-20 space-y-12">
        {/* T-Shirts */}
        <div className="rounded-xl border bg-card p-6 md:p-8 shadow-sm">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <h3 className="font-display text-3xl font-bold uppercase text-primary">
                Classic &amp; Drop-Shoulder T-Shirts
              </h3>
              <p className="text-xs text-muted-foreground">Regular &amp; Relaxed Comfort Fit • 190 GSM Combed Cotton</p>
            </div>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
              Pre-Shrunk
            </span>
          </div>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-3">Size</th>
                  <th className="p-3">Chest (in)</th>
                  <th className="p-3">Length (in)</th>
                  <th className="p-3">Shoulder (in)</th>
                  <th className="p-3">Sleeve (in)</th>
                </tr>
              </thead>
              <tbody className="divide-y font-medium">
                {TEE_CHART.map((r) => (
                  <tr key={r.size} className="hover:bg-muted/30">
                    <td className="p-3 font-bold text-primary">{r.size}</td>
                    <td className="p-3">{r.chest}&quot;</td>
                    <td className="p-3">{r.length}&quot;</td>
                    <td className="p-3">{r.shoulder}&quot;</td>
                    <td className="p-3">{r.sleeve}&quot;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Polo Shirts */}
        <div className="rounded-xl border bg-card p-6 md:p-8 shadow-sm">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <h3 className="font-display text-3xl font-bold uppercase text-primary">
                Signature Honeycomb Pique Polos
              </h3>
              <p className="text-xs text-muted-foreground">Smart-Casual Structure • Anti-Curl Collar • 220 GSM</p>
            </div>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
              Tailored Fit
            </span>
          </div>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-3">Size</th>
                  <th className="p-3">Chest (in)</th>
                  <th className="p-3">Length (in)</th>
                  <th className="p-3">Shoulder (in)</th>
                  <th className="p-3">Sleeve (in)</th>
                </tr>
              </thead>
              <tbody className="divide-y font-medium">
                {POLO_CHART.map((r) => (
                  <tr key={r.size} className="hover:bg-muted/30">
                    <td className="p-3 font-bold text-primary">{r.size}</td>
                    <td className="p-3">{r.chest}&quot;</td>
                    <td className="p-3">{r.length}&quot;</td>
                    <td className="p-3">{r.shoulder}&quot;</td>
                    <td className="p-3">{r.sleeve}&quot;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Henley T-Shirts */}
        <div className="rounded-xl border bg-card p-6 md:p-8 shadow-sm">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <h3 className="font-display text-3xl font-bold uppercase text-primary">
                Henley &amp; Waffle Knit Shirts
              </h3>
              <p className="text-xs text-muted-foreground">Textured Cotton Placket • Relaxed Silhouette</p>
            </div>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
              Bio-Washed
            </span>
          </div>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-3">Size</th>
                  <th className="p-3">Chest (in)</th>
                  <th className="p-3">Length (in)</th>
                  <th className="p-3">Shoulder (in)</th>
                  <th className="p-3">Sleeve (in)</th>
                </tr>
              </thead>
              <tbody className="divide-y font-medium">
                {HENLEY_CHART.map((r) => (
                  <tr key={r.size} className="hover:bg-muted/30">
                    <td className="p-3 font-bold text-primary">{r.size}</td>
                    <td className="p-3">{r.chest}&quot;</td>
                    <td className="p-3">{r.length}&quot;</td>
                    <td className="p-3">{r.shoulder}&quot;</td>
                    <td className="p-3">{r.sleeve}&quot;</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3-Day Exchange Assurance */}
        <div className="flex flex-col items-center justify-between gap-6 rounded-xl bg-primary p-8 text-primary-foreground md:flex-row md:p-10">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary-foreground/80">
              <Sparkles className="size-4" /> 100% Fit Confidence
            </div>
            <h3 className="mt-1 font-display text-2xl font-bold uppercase md:text-3xl">
              Still Unsure About Your Fit?
            </h3>
            <p className="mt-1 text-sm text-primary-foreground/80">
              Order with complete peace of mind. If the size doesn&apos;t fit perfectly, our 3-Day Doorstep Exchange takes care of it hassle-free.
            </p>
          </div>
          <div className="flex shrink-0 gap-3">
            <Button asChild size="lg" variant="secondary" className="uppercase tracking-wider">
              <Link href="/shop">Shop Now</Link>
            </Button>
          </div>
        </div>
      </section>
    </StoreLayout>
  );
}

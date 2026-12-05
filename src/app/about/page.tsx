import Link from "next/link";
import { ArrowRight, Sparkles, ShieldCheck, HeartHandshake, Compass } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "About Us — MEGHRO",
  description: "The story, craft, and philosophy behind MEGHRO everyday comfort clothing.",
};

export default function AboutPage() {
  return (
    <StoreLayout>
      {/* 1. EDITORIAL HERO BANNER */}
      <section className="relative overflow-hidden bg-accent/30 py-16 md:py-24 border-b">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Our Story & Craft
          </p>
          <h1 className="mt-4 font-display text-5xl font-extrabold uppercase leading-none tracking-tight text-primary md:text-7xl">
            Wear The Calm
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-foreground/80 md:text-lg">
            MEGHRO was founded in Dhaka with a singular vision: to craft pure, honest cotton clothing
            tailored specifically for Bangladesh’s tropical climate and everyday urban rhythm.
          </p>
        </div>
      </section>

      {/* 2. BRAND PHILOSOPHY & STORY */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
              The Genesis
            </span>
            <h2 className="mt-2 text-3xl font-bold uppercase leading-tight md:text-4xl">
              Why We Started MEGHRO
            </h2>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-foreground/80 md:text-base">
              <p>
                In a country known as the apparel manufacturing capital of the world, we realized
                local shoppers were often left choosing between overpriced international fast-fashion or
                low-grade synthetic fabrics that feel stiff and uncomfortable in Dhaka&apos;s heat.
              </p>
              <p>
                We wanted something quieter, calmer, and genuinely superior. We returned to the
                fundamentals: 100% combed cotton yarns, breathability, timeless silhouettes, and fair,
                honest pricing without inflated retail margins.
              </p>
              <p>
                Every stitch, rib knit collar, and seam is carefully engineered so you feel at ease
                whether commuting across town, working at your desk, or spending a slow weekend with loved ones.
              </p>
            </div>
            <div className="mt-8 flex gap-4">
              <Button asChild className="uppercase tracking-wider">
                <Link href="/shop">
                  Explore Collection <ArrowRight className="ml-2 size-4" strokeWidth={1.5} />
                </Link>
              </Button>
            </div>
          </div>

          <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-muted shadow-sm">
            <img
              src="/images/cat-men.jpg"
              alt="MEGHRO Everyday Cotton Apparel"
              className="size-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-primary/60 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-primary-foreground">
              <p className="font-display text-2xl font-bold uppercase tracking-wider">
                Crafted in Bangladesh
              </p>
              <p className="text-xs opacity-90">
                Ethical production, local craftsmanship, international quality standards.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. THREE CORE PILLARS */}
      <section className="border-y bg-accent/20 py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">
              Our Commitments
            </p>
            <h2 className="mt-2 text-3xl font-bold uppercase md:text-4xl">
              The Three Meghro Pillars
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="rounded-lg border bg-card p-8 shadow-sm">
              <div className="flex size-12 items-center justify-center rounded-md bg-accent text-primary">
                <Sparkles className="size-6" strokeWidth={1.5} />
              </div>
              <h3 className="mt-6 text-xl font-bold uppercase">100% Combed Cotton</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                We use fine combed and ring-spun cotton yarns (180–240 GSM). Long-staple fibers remove
                short impurities, resulting in an exceptionally smooth touch that resists pilling and breathes naturally.
              </p>
            </div>

            <div className="rounded-lg border bg-card p-8 shadow-sm">
              <div className="flex size-12 items-center justify-center rounded-md bg-accent text-primary">
                <ShieldCheck className="size-6" strokeWidth={1.5} />
              </div>
              <h3 className="mt-6 text-xl font-bold uppercase">Pre-Shrunk & Color-Fast</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                All fabrics undergo bio-washing and controlled pre-shrinking. Your tees and polos will
                maintain their precise fit and deep, vibrant shades wash after wash.
              </p>
            </div>

            <div className="rounded-lg border bg-card p-8 shadow-sm">
              <div className="flex size-12 items-center justify-center rounded-md bg-accent text-primary">
                <HeartHandshake className="size-6" strokeWidth={1.5} />
              </div>
              <h3 className="mt-6 text-xl font-bold uppercase">Direct & Honest Pricing</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                By operating directly online and eliminating distributor markups, we pass genuine value
                straight to you with standard transparent delivery across all 64 districts.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FABRIC & FIT DETAIL SHOWCASE */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted shadow-sm order-2 md:order-1">
            <img
              src="/images/p-henley-mint.jpg"
              alt="MEGHRO Henley Detail"
              className="size-full object-cover"
            />
          </div>

          <div className="order-1 md:order-2">
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
              Attention to Detail
            </span>
            <h2 className="mt-2 text-3xl font-bold uppercase leading-tight md:text-4xl">
              Engineered For Longevity
            </h2>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-foreground/80 md:text-base">
              <p>
                From the lycra-infused rib collars that resist curling to reinforced shoulder taping that prevents
                sagging over time, every element in a MEGHRO garment has an architectural purpose.
              </p>
              <p>
                We inspect every batch to ensure consistent seam density, skin-friendly label-free necks, and
                smooth hems that drape naturally over your waistline.
              </p>
            </div>
            <div className="mt-6 border-t pt-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="font-display text-3xl font-bold text-primary">100%</p>
                  <p className="text-xs uppercase text-muted-foreground">Combed Cotton</p>
                </div>
                <div>
                  <p className="font-display text-3xl font-bold text-primary">64</p>
                  <p className="text-xs uppercase text-muted-foreground">Districts Covered</p>
                </div>
                <div>
                  <p className="font-display text-3xl font-bold text-primary">3-Day</p>
                  <p className="text-xs uppercase text-muted-foreground">Size Exchange</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CALLOUT BANNER */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex flex-col items-center justify-between gap-6 rounded-xl bg-primary p-8 text-center text-primary-foreground md:flex-row md:text-left md:p-12">
          <div>
            <h3 className="font-display text-3xl font-bold uppercase md:text-4xl">
              Experience Everyday Calm
            </h3>
            <p className="mt-2 text-sm text-primary-foreground/80">
              Upgrade your daily wardrobe with breathable cotton essentials made for Dhaka.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" variant="secondary" className="uppercase tracking-wider">
              <Link href="/shop">Shop Now</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 uppercase tracking-wider">
              <Link href="/contact">Get In Touch</Link>
            </Button>
          </div>
        </div>
      </section>
    </StoreLayout>
  );
}

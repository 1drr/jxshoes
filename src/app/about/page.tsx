import Link from "next/link";
import { ArrowRight, Sparkles, ShieldCheck, HeartHandshake, Compass } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export const metadata = {
  title: `About Us — ${DEFAULT_BRAND_NAME}`,
  description: `The story and philosophy behind ${DEFAULT_BRAND_NAME}, a Bangladeshi online shoe store.`,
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
            Everyday Shoes, Honest Prices
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-foreground/80 md:text-lg">
            {DEFAULT_BRAND_NAME} is a Bangladeshi online shoe store — straightforward shopping,
            honest product pages, and nationwide delivery built for the country&apos;s everyday rhythm.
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
              Why We Started {DEFAULT_BRAND_NAME}
            </h2>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-foreground/80 md:text-base">
              <p>
                Footwear shopping in Bangladesh often means choosing between overpriced imports and
                inconsistent quality. We wanted a simpler, more dependable option for everyday shoppers.
              </p>
              <p>
                We went back to the fundamentals: clear product pages, honest sizing information,
                and fair pricing without inflated retail margins.
              </p>
              <p>
                Every pair we list is chosen with everyday wear in mind, so you feel at ease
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
              alt={`${DEFAULT_BRAND_NAME} footwear`}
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
              The Three {DEFAULT_BRAND_NAME} Pillars
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="rounded-lg border bg-card p-8 shadow-sm">
              <div className="flex size-12 items-center justify-center rounded-md bg-accent text-primary">
                <Sparkles className="size-6" strokeWidth={1.5} />
              </div>
              <h3 className="mt-6 text-xl font-bold uppercase">Nationwide Delivery</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                From Dhaka to all 64 districts, orders travel through national courier partners with
                cash on delivery at your door.
              </p>
            </div>

            <div className="rounded-lg border bg-card p-8 shadow-sm">
              <div className="flex size-12 items-center justify-center rounded-md bg-accent text-primary">
                <ShieldCheck className="size-6" strokeWidth={1.5} />
              </div>
              <h3 className="mt-6 text-xl font-bold uppercase">3-Day Size Exchange</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                If the size doesn&apos;t fit, request an exchange within 3 days of delivery — the pair must be
                unused and in its original condition, and our courier swaps it at your doorstep.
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
              alt={`${DEFAULT_BRAND_NAME} product detail`}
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
                From the materials to the construction, every pair we list is picked with durability and
                everyday comfort in mind.
              </p>
              <p>
                Every product page includes clear photos, size information, and honest descriptions, so
                you know exactly what you are ordering before it arrives.
              </p>
            </div>
            <div className="mt-6 border-t pt-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="font-display text-3xl font-bold text-primary">COD</p>
                  <p className="text-xs uppercase text-muted-foreground">Cash on Delivery</p>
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
              Find your next pair — dependable footwear delivered across Bangladesh.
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

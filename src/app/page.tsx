"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { 
  Truck, 
  RefreshCcw, 
  ShieldCheck, 
  ArrowRight, 
  SlidersHorizontal, 
  Star, 
  CheckCircle2, 
  Sparkles, 
  Check, 
  Copy, 
  Ruler, 
  Flame
} from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { categoriesQuery, productsQuery, publicSettingsQuery } from "@/lib/store";
import { latestReviewsQuery, publicReviewStatsQuery, type ReviewWithProduct } from "@/lib/catalog";
import { toast } from "sonner";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const toMarquee = (r: ReviewWithProduct) => ({
  id: r.id,
  name: r.author_name,
  location: r.location,
  rating: r.rating,
  title: r.title || "Verified buyer feedback",
  comment: r.body,
  product: r.products?.name ?? "",
  date: fmtDate(r.created_at),
  verified: r.verified,
});

type MarqueeReview = ReturnType<typeof toMarquee>;

const FABRIC_PILLARS = [
  {
    title: "100% Combed Cotton",
    desc: "Long-staple ring-spun yarn (190–240 GSM). Fibers are combed to remove short impurities, delivering a smooth handfeel.",
    badge: "Pure Cotton",
  },
  {
    title: "Bio-Washed & Soft",
    desc: "Enzyme bio-washing breaks down microscopic surface fibers for an ultra-soft cloud finish from day one.",
    badge: "Cloud Touch",
  },
  {
    title: "Pre-Shrunk & Color-Fast",
    desc: "Heat-stabilized pre-shrinking and reactive dyeing ensure your fit and deep shades endure 50+ wash cycles.",
    badge: "Zero Shrinkage",
  },
  {
    title: "Anti-Curl Rib Collars",
    desc: "Engineered with 5% elastane ribbing so your crew necks and polo collars stay crisp, flat, and structured.",
    badge: "Structured Fit",
  },
];

export default function Home() {
  const { data: cats = [] } = useQuery(categoriesQuery);
  const { data: products = [] } = useQuery(productsQuery);
  const { data: settings } = useQuery(publicSettingsQuery);
  const { data: latestReviews = [] } = useQuery(latestReviewsQuery);
  const { data: agg } = useQuery(publicReviewStatsQuery);
  const marqueeReviews = latestReviews.map(toMarquee);

  // Hero media from the panel: '' → bundled fallback; video type renders <video>.
  const heroSrc = settings?.hero_media_url?.trim() || "/images/hero.jpg";
  const heroIsVideo = Boolean(settings?.hero_media_url?.trim()) && settings?.hero_media_type === "video";
  const featured = products.filter((p) => p.featured);
  const newArrivals = products.slice(0, 12);

  const [copied, setCopied] = useState(false);
  const [email, setEmail] = useState("");

  const copyCode = () => {
    navigator.clipboard.writeText("MEGHRO100");
    setCopied(true);
    toast.success("Coupon code MEGHRO100 copied!");
    setTimeout(() => setCopied(false), 2500);
  };

  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    toast.success("Welcome to Meghro Club! Check your inbox for exclusive perks.");
    setEmail("");
  };

  return (
    <StoreLayout>
      {/* 1. HERO SECTION — settings-driven media (image / GIF / muted video) */}
      <section className="relative overflow-hidden bg-accent">
        {heroIsVideo ? (
          <video
            src={heroSrc}
            poster="/images/hero.jpg"
            autoPlay
            muted
            loop
            playsInline
            aria-label="MEGHRO new collection video"
            className="h-[360px] w-full object-cover object-[80%] md:h-[620px]"
          />
        ) : (
          <img
            src={heroSrc}
            alt="MEGHRO new collection"
            width={1600}
            height={912}
            className="h-[360px] w-full object-cover object-[80%] md:h-[620px]"
          />
        )}
        {/* Readability scrim — the owner hero photo is uniformly deep teal, so
            the brand-mint panel fades over the left where the copy sits. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-accent from-0% via-accent/55 via-28% to-transparent to-52% md:block"
        />
        <div className="mx-auto flex max-w-7xl flex-col justify-center px-4 py-8 md:absolute md:inset-0 md:py-0">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-primary w-fit">
            <Sparkles className="size-3.5" /> New Season · 100% Combed Cotton
          </div>
          <h1 className="mt-3 max-w-lg text-6xl font-extrabold uppercase leading-none text-primary md:text-8xl">
            Wear the calm
          </h1>
          <p className="mt-4 max-w-md text-sm text-primary/80 md:text-base leading-relaxed">
            Everyday comfort clothing crafted for Bangladesh&apos;s weather. Pure cotton tees, pique polos, and waffle henleys with honest direct pricing.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" className="uppercase tracking-wider">
              <Link href="/shop">
                Shop Collection <ArrowRight className="ml-2 size-4" strokeWidth={1.5} />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-primary/30 uppercase tracking-wider">
              <Link href="/style-finder">
                <SlidersHorizontal className="mr-2 size-4" strokeWidth={1.5} /> AI Stylist
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 2. TRUST & SERVICE BAR (4 PILLARS) */}
      <section className="border-b bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-1 sm:grid-cols-2 gap-4 px-4 py-5 text-xs font-semibold md:grid-cols-4 md:text-sm">
          <div className="flex items-center gap-2.5 justify-center">
            <Truck className="size-5 shrink-0 text-primary" strokeWidth={1.5} />
            <div>
              <p className="font-bold">Nationwide Delivery</p>
              <p className="text-[11px] font-normal text-muted-foreground">BDT 70 Dhaka · BDT 130 All 64 Districts</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 justify-center">
            <RefreshCcw className="size-5 shrink-0 text-primary" strokeWidth={1.5} />
            <div>
              <p className="font-bold">3-Day Size Exchange</p>
              <p className="text-[11px] font-normal text-muted-foreground">Hassle-free doorstep replacement</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 justify-center">
            <ShieldCheck className="size-5 shrink-0 text-primary" strokeWidth={1.5} />
            <div>
              <p className="font-bold">Cash On Delivery</p>
              <p className="text-[11px] font-normal text-muted-foreground">Inspect parcel upon arrival</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 justify-center">
            <Sparkles className="size-5 shrink-0 text-primary" strokeWidth={1.5} />
            <div>
              <p className="font-bold">100% Combed Cotton</p>
              <p className="text-[11px] font-normal text-muted-foreground">Bio-washed · Pre-shrunk fabric</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SHOP BY CATEGORY (6-COLUMN GRID) */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Catalog Directory</p>
            <h2 className="mt-1 text-4xl font-bold uppercase md:text-5xl">Shop By Category</h2>
          </div>
          <Link href="/shop" className="text-sm font-semibold underline underline-offset-4">
            View all categories
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {cats.map((c) => (
            <Link
              key={c.id}
              href={`/shop?category=${c.slug}`}
              className="group relative aspect-[3/4] overflow-hidden rounded-md bg-muted shadow-xs transition hover:shadow-md"
            >
              {c.image_url && (
                <img
                  src={c.image_url}
                  alt={c.name}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary/95 via-primary/60 to-transparent p-3 pt-8">
                <span className="font-display text-xl font-bold uppercase text-primary-foreground block">
                  {c.name}
                </span>
                <span className="text-[11px] text-primary-foreground/80 flex items-center gap-1 mt-0.5 group-hover:underline">
                  Explore <ArrowRight className="size-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. BEST SELLERS ROW */}
      <ProductRow 
        title="Best Sellers" 
        subtitle="Customer favorites tailored for everyday calm" 
        items={featured.slice(0, 8)} 
      />

      {/* 5. BRAND STORY & CRAFT BANNER */}
      <section className="border-y bg-accent/30 py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 md:grid-cols-2">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-primary">
              <Flame className="size-3.5" /> Engineered for Dhaka Climate
            </div>
            <h2 className="mt-2 text-4xl font-extrabold uppercase leading-tight text-primary md:text-5xl">
              Everyday comfort, zero compromises.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-foreground/80 md:text-base">
              MEGHRO makes simple, comfortable everyday clothing — t-shirts, pique polos, and henleys in pure combed cotton, designed specifically for Bangladesh’s tropical humidity. We focus on soft fabric weight, pre-shrunk stability, honest direct pricing, and swift delivery across all 64 districts.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Button asChild className="uppercase tracking-wider">
                <Link href="/about">
                  Our Craft &amp; Story <ArrowRight className="ml-2 size-4" strokeWidth={1.5} />
                </Link>
              </Button>
              <Button asChild variant="outline" className="uppercase tracking-wider">
                <Link href="/size-guide">
                  <Ruler className="mr-2 size-4" strokeWidth={1.5} /> Size Guide
                </Link>
              </Button>
            </div>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-muted shadow-sm">
            <img
              src="/images/p-tee-teal.jpg"
              alt="MEGHRO cotton basics"
              loading="lazy"
              className="size-full object-cover"
            />
            <div className="absolute bottom-4 left-4 rounded-md bg-primary/90 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary-foreground backdrop-blur-xs">
              100% Combed Cotton · 190 GSM
            </div>
          </div>
        </div>
      </section>

      {/* 6. FABRIC & QUALITY HIGHLIGHTS (4 CARDS) */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Built To Endure</p>
          <h2 className="mt-1 text-3xl font-bold uppercase md:text-4xl">Why Meghro Basics Feel Different</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            From yarn selection to final collar stitching, every detail is engineered for tropical comfort.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FABRIC_PILLARS.map((col, idx) => (
            <div key={idx} className="rounded-lg border bg-card p-6 shadow-xs flex flex-col justify-between">
              <div>
                <span className="inline-block rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-primary uppercase">
                  {col.badge}
                </span>
                <h3 className="mt-4 font-display text-2xl font-bold uppercase text-foreground">
                  {col.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {col.desc}
                </p>
              </div>
              <div className="mt-4 pt-4 border-t flex items-center gap-1.5 text-xs font-semibold text-primary">
                <CheckCircle2 className="size-3.5" /> Verified Quality
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. NEW ARRIVALS — BANNER + GRID + MORE PRODUCTS */}
      <NewArrivalsSection items={newArrivals} />

      {/* 8. CUSTOMER REVIEWS & TESTIMONIALS (মহাগুরুত্বপূর্ণ) */}
      <section className="border-t bg-accent/20 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-1 text-amber-500 mb-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`size-4 ${
                      (agg?.total ?? 0) > 0 && i < Math.round(Number(agg?.avg_rating ?? 0))
                        ? "fill-amber-500 text-amber-500"
                        : "text-muted-foreground/40"
                    }`}
                  />
                ))}
                <span className="ml-2 font-display text-xl font-bold text-foreground">
                  {(agg?.total ?? 0) > 0 ? `${Number(agg?.avg_rating).toFixed(1)} / 5.0` : "New store"}
                </span>
                <span className="text-xs text-muted-foreground ml-1">
                  ({agg?.total ?? 0} Verified Customer Reviews)
                </span>
              </div>
              <h2 className="text-3xl font-bold uppercase md:text-5xl">
                Loved By Shoppers
              </h2>
            </div>
            <p className="max-w-md text-xs md:text-sm text-muted-foreground">
              Real feedback from verified customers across Dhaka, Chattogram, Sylhet, and beyond who live in MEGHRO everyday.
            </p>
          </div>

          {/* Continuous right-to-left auto-swiping reviews (pause on hover) */}
          {marqueeReviews.length > 0 ? (
            <div className="marquee-viewport marquee-mask mt-10 overflow-hidden" role="region" aria-label="Customer reviews carousel">
              <div className="marquee-track">
                {[0, 1].map((copy) => (
                  <div key={copy} className="flex shrink-0 gap-5 pr-5" aria-hidden={copy === 1}>
                    {marqueeReviews.map((rev) => (
                      <ReviewCard key={`${copy}-${rev.id}`} rev={rev} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-10 text-center text-sm text-muted-foreground">
              Customer reviews will appear here as verified buyers share feedback.
            </p>
          )}
          <p className="mt-4 text-center text-[11px] text-muted-foreground">
            Hover to pause · Reviews from verified buyers
          </p>
        </div>
      </section>

      {/* 9. AI STYLE FINDER SHOWCASE (ELEVATED & PROFESSIONAL) */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-[#00262E] via-[#00333D] to-[#011B20] p-6 sm:p-10 lg:p-14 text-white shadow-2xl">
          {/* Ambient Lighting Accents */}
          <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 -bottom-24 size-96 rounded-full bg-teal-400/10 blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            {/* Left Column: Editorial Value Proposition & Actions (7 cols) */}
            <div className="lg:col-span-7">
              {/* Top Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-950/50 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200 backdrop-blur-md">
                <Sparkles className="size-3.5 text-cyan-300 animate-pulse" />
                <span>AI Concierge · Smart Curation</span>
              </div>

              {/* Title */}
              <h2 className="mt-4 font-display text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.05]">
                Find Your <span className="bg-gradient-to-r from-cyan-200 via-white to-cyan-400 bg-clip-text text-transparent">Perfect Style</span>
              </h2>

              {/* Description */}
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-gray-200 sm:text-base">
                কোন অনুষ্ঠানে কী পরবেন সিদ্ধান্ত নিতে পারছেন না? আপনার পছন্দের কাট, কাঙ্ক্ষিত সাইজ আর বাজেট লিখুন — আমাদের ইন্টেলিজেন্ট এআই স্টাইলিস্ট সরাসরি ইন-স্টক কালেকশন থেকে আবহাওয়াবান্ধব সেরা লুক সাজেস্ট করবে।
              </p>

              {/* 3 Value Pillars */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                    <CheckCircle2 className="size-3.5 shrink-0" /> Live Inventory
                  </div>
                  <p className="mt-1 text-[11px] text-gray-300">
                    কেবল স্টকে থাকা সাইজ ও কালার সরাসরি ফিল্টার হয়
                  </p>
                </div>

                <div className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                    <CheckCircle2 className="size-3.5 shrink-0" /> Climate Tailored
                  </div>
                  <p className="mt-1 text-[11px] text-gray-300">
                    বাংলাদেশি আবহাওয়ার জন্য উপযোগী ১০০% কম্বড কটন
                  </p>
                </div>

                <div className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                    <CheckCircle2 className="size-3.5 shrink-0" /> Instant Match
                  </div>
                  <p className="mt-1 text-[11px] text-gray-300">
                    সেকেন্ডের মধ্যে পার্সোনালাইজড স্টাইল রেকমেন্ডেশন
                  </p>
                </div>
              </div>

              {/* Quick Suggestion Chips */}
              <div className="mt-6">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-200/80">
                  জনপ্রিয় স্টাইল সার্চ:
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    "অফিসের জন্য ফর্মাল পোলো",
                    "ঈদ ও উৎসবের ক্যাজুয়াল লুক",
                    "উইকেন্ড ট্রাভেল ওয়াফল হেনলি",
                    "রিল্যাক্সড ড্রপ-শোল্ডার টি"
                  ].map((tag, i) => (
                    <Link
                      key={i}
                      href="/style-finder"
                      className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-gray-200 transition-colors hover:border-cyan-300 hover:bg-white/15 hover:text-white"
                    >
                      {tag} ↗
                    </Link>
                  ))}
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button
                  asChild
                  size="lg"
                  className="h-11 bg-white px-6 font-bold uppercase tracking-wider text-primary shadow-lg transition-all hover:bg-gray-100 hover:shadow-cyan-500/20 text-xs sm:text-sm"
                >
                  <Link href="/style-finder">
                    <Sparkles className="mr-2 size-4 text-primary" /> Start AI Stylist
                    <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-11 border-white/20 bg-white/5 px-5 uppercase tracking-wider text-white transition-all hover:border-white/40 hover:bg-white/15 hover:text-white text-xs sm:text-sm"
                >
                  <Link href="/size-guide">
                    <Ruler className="mr-2 size-4" /> Size &amp; Fit Guide
                  </Link>
                </Button>
              </div>
            </div>

            {/* Right Column: High-End Live Stylist Interactive Preview Card (5 cols) */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md rounded-2xl border border-white/20 bg-slate-950/70 p-5 shadow-2xl backdrop-blur-xl">
                {/* Simulation Widget Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="relative flex size-2.5">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-200">
                      AI Stylist Active
                    </span>
                  </div>
                  <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                    Live Stock Sync
                  </span>
                </div>

                {/* Simulated Customer Prompt */}
                <div className="mt-4 rounded-lg border border-white/10 bg-white/5 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Live User Query
                  </p>
                  <p className="mt-1 text-xs font-medium italic text-gray-100">
                    &ldquo;অফিস ও ক্লায়েন্ট মিটিংয়ের জন্য হালকা আরামদায়ক পোলো, সাইজ L, বাজেট ১,০০০ টাকার মধ্যে&rdquo;
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-cyan-300">
                    <span className="rounded border border-cyan-800/40 bg-cyan-950/80 px-1.5 py-0.5">Occasion: Office</span>
                    <span className="rounded border border-cyan-800/40 bg-cyan-950/80 px-1.5 py-0.5">Size: L</span>
                    <span className="rounded border border-cyan-800/40 bg-cyan-950/80 px-1.5 py-0.5">&lt; BDT 1,000</span>
                  </div>
                </div>

                {/* Simulated Recommendation Result Card */}
                <div className="mt-3 overflow-hidden rounded-xl border border-white/15 bg-gradient-to-b from-white/10 to-white/5 p-3 transition-transform duration-300 hover:scale-[1.02]">
                  <div className="flex gap-3.5">
                    <div className="relative aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                      <img
                        src="/images/p-polo-navy.jpg"
                        alt="Navy Pique Polo"
                        className="size-full object-cover"
                      />
                      <div className="absolute top-1 left-1 rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs">
                        98% Match
                      </div>
                    </div>
                    <div className="flex flex-1 min-w-0 flex-col justify-between py-0.5">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                          Top Recommendation
                        </span>
                        <h4 className="mt-0.5 truncate text-sm font-bold text-white">
                          Men&apos;s Pique Polo · Classic Navy
                        </h4>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-sm font-extrabold text-white">BDT 890</span>
                          <span className="rounded border border-emerald-800/50 bg-emerald-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                            In Stock: L
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 rounded border-l-2 border-cyan-400 bg-black/40 p-2 text-[11px] leading-snug text-gray-300">
                        <span className="font-semibold text-cyan-200">AI Stylist Note:</span> &ldquo;২১০ জিএসএম পিক কটন ফেব্রিক এবং অ্যান্টি-কার্ল কলার অফিসের সারাদিনের পরিচ্ছন্ন লুক নিশ্চিত করে।&rdquo;
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Status & Link */}
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-gray-400">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="size-3.5" /> Verified In-Stock
                  </span>
                  <Link
                    href="/style-finder"
                    className="flex items-center gap-1 font-semibold text-cyan-300 hover:text-cyan-200 hover:underline"
                  >
                    Try Your Query <ArrowRight className="size-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. MEGHRO PERKS / DISCOUNT VOUCHER BANNER */}
      <section className="mx-auto max-w-7xl px-4 pb-16">
        <div className="rounded-xl border border-dashed border-primary/30 bg-card p-6 md:p-10 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <span className="inline-block rounded-full bg-sale/10 px-3 py-1 text-xs font-bold text-sale uppercase tracking-wider">
                Limited First-Order Perk
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold uppercase md:text-4xl text-primary">
                Get BDT 100 OFF Your First Order
              </h2>
              <p className="mt-2 text-xs md:text-sm text-muted-foreground leading-relaxed">
                Use the voucher code below at checkout to enjoy an instant BDT 100 discount on your first order of 100% combed cotton essentials.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-md border-2 border-primary bg-muted px-4 py-2 font-mono font-bold tracking-wider text-primary text-sm md:text-base">
                  <span>MEGHRO100</span>
                  <button
                    onClick={copyCode}
                    className="hover:opacity-75 transition"
                    aria-label="Copy coupon code"
                  >
                    {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                  </button>
                </div>
                <Button asChild size="sm" variant="outline" className="uppercase text-xs">
                  <Link href="/checkout?coupon=MEGHRO100">Use at checkout</Link>
                </Button>
              </div>
            </div>

            <div className="rounded-lg bg-accent/40 p-5 md:p-6 border">
              <h3 className="text-sm font-bold uppercase tracking-wider text-primary">
                Join The Meghro Club
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Get notified about new seasonal fabric drops, secret discounts, and restock alerts.
              </p>
              <form onSubmit={subscribe} className="mt-4 flex gap-2">
                <Input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-card text-xs"
                />
                <Button type="submit" className="uppercase text-xs tracking-wider shrink-0">
                  Subscribe
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </StoreLayout>
  );
}

function ProductRow({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle?: string;
  items: Parameters<typeof ProductCard>[0]["p"][];
}) {
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-4xl font-bold uppercase md:text-5xl">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        <Link href="/shop" className="text-sm font-semibold underline underline-offset-4">
          View all
        </Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </div>
    </section>
  );
}

function ReviewCard({
  rev,
}: {
  rev: MarqueeReview;
}) {
  return (
    <article className="flex w-[300px] shrink-0 flex-col justify-between rounded-lg border bg-card p-6 shadow-xs sm:w-[360px]">
      <div>
        <div className="flex items-center justify-between">
          <div className="flex text-amber-500">
            {[...Array(rev.rating)].map((_, i) => (
              <Star key={i} className="size-3.5 fill-amber-500 text-amber-500" />
            ))}
          </div>
          <span className="text-[11px] text-muted-foreground">{rev.date}</span>
        </div>
        <h3 className="mt-3 text-base font-bold text-foreground">
          &ldquo;{rev.title}&rdquo;
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-foreground/80 italic">
          {rev.comment}
        </p>
      </div>

      <div className="mt-6 border-t pt-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-foreground">{rev.name}</p>
            <p className="text-[11px] text-muted-foreground">{rev.location}</p>
          </div>
          {rev.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="size-3" /> Verified Buyer
            </span>
          )}
        </div>
        <p className="mt-1.5 text-[10px] text-primary font-medium">
          Purchased: {rev.product}
        </p>
      </div>
    </article>
  );
}

function NewArrivalsSection({ items }: { items: Parameters<typeof ProductCard>[0]["p"][] }) {
  if (!items.length) return null;
  const previews = items.slice(0, 3);
  return (
    <section className="mx-auto max-w-7xl px-4 py-14">
      {/* NEW ARRIVALS BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-sm">
        {/* Decorative ambient shapes */}
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-primary-foreground/[0.06]" />
        <div className="pointer-events-none absolute -right-6 top-1/2 size-36 rounded-full bg-accent/15" />
        <div className="pointer-events-none absolute -left-24 -bottom-28 size-80 rounded-full bg-primary-foreground/[0.05]" />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 p-6 sm:p-10 md:grid-cols-12 md:p-12">
          <div className="md:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] backdrop-blur-xs">
              <Sparkles className="size-3.5" /> Just Landed · Fresh Drops
            </div>
            <h2 className="mt-3 text-5xl font-extrabold uppercase leading-[0.95] md:text-7xl">
              New Arrivals
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-primary-foreground/85">
              Fresh everyday silhouettes in pure combed cotton — new colors and fits dropping every week, made for Bangladesh&rsquo;s weather.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[`${items.length} Fresh Styles`, "100% Combed Cotton", "Free Size Exchange"].map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary-foreground/90"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          {/* Floating product previews */}
          <div className="hidden md:col-span-5 md:flex items-center justify-end gap-3">
            {previews.map((p, i) => (
              <div
                key={p.id}
                className={`relative aspect-[3/4] w-28 overflow-hidden rounded-xl border border-primary-foreground/20 bg-primary-foreground/10 shadow-lg lg:w-32 ${
                  i === 0 ? "rotate-[-6deg] translate-y-2" : i === 2 ? "rotate-[6deg] translate-y-2" : "rotate-0 z-10"
                } transition-transform duration-300 hover:rotate-0 hover:scale-105`}
              >
                {p.images[0] && (
                  <img
                    src={p.images[0]}
                    alt={p.name}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* PRODUCT GRID (12 ITEMS) */}
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </div>

      {/* MORE PRODUCTS BUTTON */}
      <div className="mt-10 flex justify-center">
        <Button
          asChild
          size="lg"
          variant="outline"
          className="h-12 border-primary/40 px-10 uppercase tracking-wider transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          <Link href="/shop">
            More Products <ArrowRight className="ml-2 size-4" strokeWidth={1.5} />
          </Link>
        </Button>
      </div>
    </section>
  );
}

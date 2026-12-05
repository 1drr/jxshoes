"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, SlidersHorizontal, Sparkles } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import type { Database } from "@/integrations/supabase/types";

type Product = Database["public"]["Tables"]["products"]["Row"];

const GENDERS = [
  { value: "men", en: "Men", bn: "পুরুষ" },
  { value: "women", en: "Women", bn: "মহিলা" },
  { value: "unisex / anyone", en: "Unisex", bn: "ইউনিসেক্স" },
];

const occasions = ["Casual", "Office", "Eid / Festival", "Party", "Travel", "Gym"];
const sizes = ["S", "M", "L", "XL", "XXL"];
const BUDGETS = [500, 800, 1000, 1500, 2000];

type Result = {
  error: string | null;
  picks: { product: Product; reason: string }[];
  message: string;
};

const STEPS = ["Who", "Occasion", "Fit", "Budget"];

export default function StyleFinderPage() {
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState<string | null>(null);
  const [occasion, setOccasion] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [budget, setBudget] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const composedText = [
    gender ? `Looking for ${gender}` : "",
    text.trim(),
  ]
    .filter(Boolean)
    .join(". ")
    .slice(0, 500);

  const canNext =
    (step === 0 && !!gender) ||
    step === 1 ||
    step === 2 ||
    (step === 3 && composedText.length >= 3);

  async function submit() {
    if (composedText.length < 3) return;
    setLoading(true);
    setResult(null);
    try {
      const b = parseInt(budget, 10);
      const res = await fetch("/api/style-finder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: composedText,
          occasion,
          size,
          maxBudget: b > 0 ? b : null,
        }),
      });
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ error: "কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন।", picks: [], message: "" });
    } finally {
      setLoading(false);
    }
  }

  const chip = (on: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-sm transition ${
      on ? "border-primary bg-primary text-primary-foreground shadow-xs" : "border-border hover:border-primary bg-card"
    }`;

  return (
    <StoreLayout>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
          <SlidersHorizontal className="size-4" strokeWidth={1.25} /> Style Concierge
        </p>
        <h1 className="mt-2 text-4xl font-extrabold uppercase md:text-5xl">Curate Your Style</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          ৪টি ছোট ধাপে আপনার পছন্দ জানান — আমাদের ডিজিটাল স্টাইলিস্ট স্টকে থাকা পোশাক থেকে সেরা লুক সাজেস্ট করবে।
        </p>

        {/* Progress dots */}
        <div className="mt-6 flex items-center gap-2" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <span
                className={`flex size-6 items-center justify-center rounded-full text-[11px] font-bold transition ${
                  i < step
                    ? "bg-primary text-primary-foreground"
                    : i === step
                      ? "border-2 border-primary text-primary"
                      : "border border-border text-muted-foreground"
                }`}
                aria-current={i === step ? "step" : undefined}
              >
                {i + 1}
              </span>
              <span className={`hidden text-[11px] font-semibold uppercase sm:inline ${i === step ? "text-foreground" : "text-muted-foreground"}`}>
                {label}
              </span>
              {i < STEPS.length - 1 && <span className="h-px w-6 bg-border" aria-hidden />}
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-xl bg-card p-5 shadow-sm sm:p-6">
          {step === 0 && (
            <div>
              <p className="text-sm font-bold uppercase tracking-wider">১. কার জন্য খুঁজছেন?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {GENDERS.map((g) => (
                  <button key={g.value} type="button" className={chip(gender === g.value)} onClick={() => setGender(g.value)}>
                    {g.en} · {g.bn}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <p className="text-sm font-bold uppercase tracking-wider">২. কোন উপলক্ষে?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {occasions.map((o) => (
                  <button key={o} type="button" className={chip(occasion === o)} onClick={() => setOccasion(occasion === o ? null : o)}>
                    {o}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">চাইলে এড়িয়ে যেতে পারেন — Next চাপুন।</p>
            </div>
          )}

          {step === 2 && (
            <div>
              <p className="text-sm font-bold uppercase tracking-wider">৩. সাইজ?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {sizes.map((s) => (
                  <button key={s} type="button" className={`${chip(size === s)} size-12 rounded-md text-center`} onClick={() => setSize(size === s ? null : s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-wider">৪. বাজেট</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {BUDGETS.map((b) => (
                    <button key={b} type="button" className={chip(budget === String(b))} onClick={() => setBudget(budget === String(b) ? "" : String(b))}>
                      ৳{b.toLocaleString("en-BD")}
                    </button>
                  ))}
                  <Input
                    type="number"
                    min={1}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="Custom BDT"
                    className="w-36"
                    aria-label="Custom budget in BDT"
                  />
                </div>
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wider">আর কিছু বলতে চান? (optional)</p>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={500}
                  rows={3}
                  className="mt-2"
                  placeholder="যেমন: হালকা রঙের পোলো চাই, অফিসে পরব।"
                />
              </div>
            </div>
          )}

          {/* Wizard controls */}
          <div className="mt-6 flex items-center justify-between gap-3 border-t pt-4">
            <Button
              type="button"
              variant="ghost"
              className="uppercase text-xs"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0 || loading}
            >
              <ArrowLeft className="mr-1.5 size-4" /> Back
            </Button>
            {step < STEPS.length - 1 ? (
              <Button type="button" className="uppercase tracking-wider text-xs" disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
                Next <ArrowRight className="ml-1.5 size-4" />
              </Button>
            ) : (
              <Button type="button" className="uppercase tracking-wider text-xs" disabled={!canNext || loading} onClick={submit}>
                <Sparkles className="mr-1.5 size-4" /> {loading ? "খুঁজছি…" : "Suggest my style"}
              </Button>
            )}
          </div>
        </div>

        {/* Skeleton loading */}
        {loading && (
          <div className="mt-8">
            <div className="h-6 w-72 animate-pulse rounded bg-muted" />
            <div className="mt-4 grid grid-cols-2 gap-6 md:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i}>
                  <div className="aspect-[3/4] animate-pulse rounded-md bg-muted" />
                  <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="mt-1 h-3 w-1/2 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          </div>
        )}

        {result?.error && (
          <p className="mt-6 rounded-md bg-destructive/10 p-4 text-destructive">{result.error}</p>
        )}

        {result && !result.error && !loading && (
          <div className="mt-8">
            {result.message && (
              <p className="rounded-md border bg-secondary/50 p-4 text-sm font-medium">{result.message}</p>
            )}
            <div className="mt-4 grid grid-cols-2 gap-6 md:grid-cols-3">
              {result.picks.map(({ product, reason }) => (
                <div key={product.id}>
                  <ProductCard p={product} />
                  <span className="mt-2 inline-block rounded-full bg-primary/10 px-3 py-1 text-[11px] font-medium text-primary">
                    {reason}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}

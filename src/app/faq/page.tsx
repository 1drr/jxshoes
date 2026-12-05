"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  HelpCircle, 
  Search, 
  Truck, 
  CreditCard, 
  Ruler, 
  RefreshCw, 
  Sparkles, 
  ShieldCheck,
  ArrowRight
} from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type FAQItem = {
  q: string;
  a: string;
  cat: "delivery" | "payment" | "size" | "returns" | "care" | "privacy";
};

const FAQS: FAQItem[] = [
  // DELIVERY
  {
    cat: "delivery",
    q: "How long does delivery take across Bangladesh?",
    a: "Deliveries inside Dhaka typically take 24 to 48 hours. For locations outside Dhaka (all 64 districts), parcels arrive within 48 to 72 hours via our trusted courier partners (Steadfast and Pathao Courier).",
  },
  {
    cat: "delivery",
    q: "What are your delivery charges?",
    a: "Delivery inside Dhaka is BDT 60. Delivery outside Dhaka across all districts of Bangladesh is BDT 120. These charges are fixed regardless of the parcel weight.",
  },
  {
    cat: "delivery",
    q: "Can I track my order once it is dispatched?",
    a: "Yes! Every order receives a unique order number (e.g. #1042). You can enter your order number and phone number on our dedicated 'Track Order' page anytime to view live delivery updates.",
  },
  {
    cat: "delivery",
    q: "Do you deliver to sub-districts (Thana/Upazila levels)?",
    a: "Yes, our courier partners cover almost all upazilas across Bangladesh. If home delivery is temporarily restricted in remote areas, delivery is arranged via the nearest courier branch hub.",
  },

  // PAYMENT
  {
    cat: "payment",
    q: "How does Cash on Delivery (COD) work with bKash?",
    a: "To confirm and protect against fake orders, we only require the small delivery charge (BDT 60 for Dhaka or BDT 120 outside Dhaka) sent via bKash. The entire product amount is paid in Cash on Delivery when you receive and check your parcel.",
  },
  {
    cat: "payment",
    q: "How do I verify my bKash payment for the delivery charge?",
    a: "Immediately after clicking 'Checkout', you will be guided to our secure payment screen with our official merchant bKash number. Send the delivery charge from your bKash app, enter the sender number, and our system verifies it swiftly.",
  },
  {
    cat: "payment",
    q: "Will I receive an SMS confirmation after placing an order?",
    a: "Yes. Once your delivery payment is submitted and approved, our automated gateway sends an instant order confirmation SMS with your order number and invoice link.",
  },

  // SIZING & FIT
  {
    cat: "size",
    q: "How do I know my correct size before ordering?",
    a: "Every product page features a detailed size chart with chest (chest width in inches) and length measurements (S: 38\" chest, M: 40\", L: 42\", XL: 44\", XXL: 46\"). We recommend measuring your favorite t-shirt flat on a surface to match.",
  },
  {
    cat: "size",
    q: "Are MEGHRO shirts regular fit or oversized?",
    a: "We offer both! Our Classic Tees and Polos feature a modern regular fit, while products titled 'Oversized' or 'Drop-Shoulder' feature a boxier streetwear cut with relaxed shoulders.",
  },
  {
    cat: "size",
    q: "Will MEGHRO cotton garments shrink after washing?",
    a: "No. All our fabrics undergo controlled pre-shrinking and bio-washing during yarn finishing, guaranteeing that garment dimensions remain stable through ordinary cold washes.",
  },

  // RETURNS & EXCHANGE
  {
    cat: "returns",
    q: "What is your return and exchange policy?",
    a: "We offer a hassle-free 3-day size exchange guarantee. If the size does not fit you perfectly, notify us within 3 days of parcel delivery. The item must be unused, unwashed, and have all original tags intact.",
  },
  {
    cat: "returns",
    q: "How is an exchange executed at my doorstep?",
    a: "When you request an exchange, our courier delivers your replacement size and simultaneously collects the previous item directly at your doorstep so you never have to visit a courier office.",
  },
  {
    cat: "returns",
    q: "What if I receive a damaged or incorrect product?",
    a: "In the rare event of a defective or wrong item, we will replace it immediately at zero cost to you, covering both return and reshipment fees.",
  },

  // CARE & WASH
  {
    cat: "care",
    q: "How should I wash and care for MEGHRO cotton tees and polos?",
    a: "Machine wash or hand wash in cold water (30°C or below). Always turn the garment inside out before washing to protect the fabric surface. Line dry in the shade to prevent sun fading, and iron on medium heat.",
  },
  {
    cat: "care",
    q: "Can I use bleach on white garments?",
    a: "We advise against chlorine bleach as it degrades natural cotton fibers. Use oxygen-based mild stain removers instead for long-lasting crispness.",
  },

  // PRIVACY
  {
    cat: "privacy",
    q: "Do you share my phone number or personal details?",
    a: "Never. Your contact number, address, and email are solely used for courier logistics and order updates. We will never sell, rent, or spam your contact information.",
  },
  {
    cat: "privacy",
    q: "Do you use cookies or the Meta (Facebook) Pixel?",
    a: "Yes, we use the standard Meta Pixel to evaluate the efficiency of our social advertisements. It captures anonymous analytics (e.g. pages viewed, purchase values) and never shares your private personal details with third parties.",
  },
];

const CATEGORIES = [
  { id: "all", label: "All Questions" },
  { id: "delivery", label: "Delivery & Shipping", icon: Truck },
  { id: "payment", label: "Payment & bKash", icon: CreditCard },
  { id: "size", label: "Sizing & Fit", icon: Ruler },
  { id: "returns", label: "Returns & Exchange", icon: RefreshCw },
  { id: "care", label: "Garment Care", icon: Sparkles },
  { id: "privacy", label: "Privacy & Security", icon: ShieldCheck },
] as const;

export default function FAQPage() {
  const [activeCat, setActiveCat] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filtered = FAQS.filter((item) => {
    const matchesCat = activeCat === "all" || item.cat === activeCat;
    const matchesSearch =
      !search.trim() ||
      item.q.toLowerCase().includes(search.toLowerCase()) ||
      item.a.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <StoreLayout>
      {/* 1. HERO HEADER */}
      <section className="bg-accent/30 py-12 md:py-16 border-b">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Help Center & FAQ
          </p>
          <h1 className="mt-3 font-display text-5xl font-extrabold uppercase tracking-tight text-primary md:text-6xl">
            Frequently Asked Questions
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm text-foreground/80 md:text-base">
            Everything you need to know about shopping, nationwide delivery, sizing, and payments at MEGHRO.
          </p>

          {/* Quick Search */}
          <div className="relative mx-auto mt-6 max-w-md">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search questions (e.g. delivery, bKash, return, size)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-11 bg-background shadow-sm"
            />
          </div>
        </div>
      </section>

      {/* 2. CATEGORY PILL FILTER */}
      <section className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto px-4 py-3 text-xs font-semibold scrollbar-none">
          {CATEGORIES.map((c) => {
            const active = activeCat === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setActiveCat(c.id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted text-foreground/80 hover:bg-muted/80"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. FAQ ACCORDION LIST */}
      <section className="mx-auto max-w-4xl px-4 py-12 md:py-16">
        {filtered.length === 0 ? (
          <div className="rounded-lg border bg-card p-12 text-center">
            <HelpCircle className="mx-auto size-12 text-muted-foreground/60" />
            <h3 className="mt-4 font-display text-xl font-bold uppercase">No matching answers found</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Try searching with different keywords, or message our support team directly.
            </p>
            <Button asChild className="mt-6 uppercase tracking-wider" size="sm">
              <Link href="/contact">Contact Support</Link>
            </Button>
          </div>
        ) : (
          <Accordion type="single" collapsible className="space-y-3">
            {filtered.map((item, idx) => (
              <AccordionItem
                key={idx}
                value={`faq-${idx}`}
                className="rounded-lg border bg-card px-5 shadow-sm"
              >
                <AccordionTrigger className="text-left font-semibold text-foreground py-4 hover:no-underline">
                  <span className="text-base">{item.q}</span>
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground pb-4 border-t pt-3">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </section>

      {/* 4. ASSISTANCE FOOTER BANNER */}
      <section className="border-t bg-accent/20 py-12">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 px-4 text-center md:flex-row md:text-left">
          <div>
            <h3 className="font-display text-2xl font-bold uppercase md:text-3xl">
              Still Have Questions?
            </h3>
            <p className="mt-1 text-sm text-foreground/80">
              Our Dhaka team is available daily from 10:00 AM to 10:00 PM to help you.
            </p>
          </div>
          <div className="flex gap-3">
            <Button asChild className="uppercase tracking-wider">
              <Link href="/contact">
                Contact Us <ArrowRight className="ml-2 size-4" strokeWidth={1.5} />
              </Link>
            </Button>
            <Button asChild variant="outline" className="uppercase tracking-wider">
              <a href="https://wa.me/8801884445550" target="_blank" rel="noreferrer">
                WhatsApp Us
              </a>
            </Button>
          </div>
        </div>
      </section>
    </StoreLayout>
  );
}

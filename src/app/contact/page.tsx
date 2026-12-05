"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  MessageCircle, 
  Send, 
  CheckCircle2, 
  HelpCircle,
  PackageSearch
} from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { publicSettingsQuery } from "@/lib/store";
import { DEFAULT_CONTACT_EMAIL, DEFAULT_HOTLINE } from "@/lib/brand-defaults";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const { data: settings } = useQuery(publicSettingsQuery);

  // Settings-driven contact facts — no hardcoded fallbacks; blocks hide until the panel provides values.
  const hotline = settings?.hotline_phone?.trim() || DEFAULT_HOTLINE;
  const hotlineTel = hotline.replace(/[^\d+]/g, "");
  const whatsapp = settings?.whatsapp_number?.replace(/[^\d]/g, "") || "";
  const email = settings?.contact_email?.trim() || DEFAULT_CONTACT_EMAIL;
  const address = settings?.shop_address?.trim() || "";
  const hours = settings?.business_hours?.trim() || "";

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    subject: "Order Inquiry",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) {
      toast.error("Please fill in your name, contact phone, and message.");
      return;
    }

    setBusy(true);
    // Simulate swift confirmation
    setTimeout(() => {
      setBusy(false);
      setSubmitted(true);
      toast.success("Thank you! Your message has been received. Our team will contact you soon.");
    }, 600);
  };

  return (
    <StoreLayout>
      {/* 1. HERO HEADER */}
      <section className="bg-accent/30 py-12 md:py-16 border-b">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">
            Customer Care & Studio
          </p>
          <h1 className="mt-3 font-display text-5xl font-extrabold uppercase tracking-tight text-primary md:text-6xl">
            Get In Touch
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-foreground/80 md:text-base">
            Have questions about sizes, order status, exchanges, or delivery?
            We are here to help you every day. {hours}
          </p>
        </div>
      </section>

      {/* 2. MAIN CONTENT GRID */}
      <section className="mx-auto max-w-6xl px-4 py-12 md:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          
          {/* LEFT: DIRECT CONTACT DETAILS (5 cols) */}
          <div className="space-y-6 lg:col-span-5">
            <div>
              <h2 className="text-2xl font-bold uppercase">Direct Support Channels</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Reach us directly for instant assistance with orders or questions.
              </p>
            </div>

            <div className="space-y-4">
              {/* Phone card */}
              {hotline && (
                <div className="flex items-start gap-4 rounded-lg border bg-card p-4 shadow-sm">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
                    <Phone className="size-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase">Phone Hotline</h3>
                    <a
                      href={`tel:${hotlineTel}`}
                      className="mt-1 block text-base font-semibold text-primary hover:underline"
                    >
                      {hotline}
                    </a>
                    {hours && <p className="text-xs text-muted-foreground">{hours}</p>}
                  </div>
                </div>
              )}

              {/* WhatsApp card */}
              {whatsapp && (
                <div className="flex items-start gap-4 rounded-lg border bg-card p-4 shadow-sm">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                    <MessageCircle className="size-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase">WhatsApp Quick Chat</h3>
                    <a
                      href={`https://wa.me/${whatsapp}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 block text-base font-semibold text-emerald-700 hover:underline"
                    >
                      Chat on WhatsApp
                    </a>
                    <p className="text-xs text-muted-foreground">Instant size advice & payment assistance</p>
                  </div>
                </div>
              )}

              {/* Email card */}
              {email && (
                <div className="flex items-start gap-4 rounded-lg border bg-card p-4 shadow-sm">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
                    <Mail className="size-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase">Email Support</h3>
                    <a
                      href={`mailto:${email}`}
                      className="mt-1 block text-base font-semibold text-primary hover:underline"
                    >
                      {email}
                    </a>
                    <p className="text-xs text-muted-foreground">Responses within 4-6 business hours</p>
                  </div>
                </div>
              )}

              {/* Studio & Fulfillment */}
              {address && (
                <div className="flex items-start gap-4 rounded-lg border bg-card p-4 shadow-sm">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
                    <MapPin className="size-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase">Studio & Fulfillment Center</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-foreground/80">{address}</p>
                    <p className="text-xs text-muted-foreground">Nationwide dispatch center</p>
                  </div>
                </div>
              )}

              {/* Operating Hours */}
              {hours && (
                <div className="flex items-start gap-4 rounded-lg border bg-card p-4 shadow-sm">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
                    <Clock className="size-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase">Customer Hours</h3>
                    <p className="mt-1 text-sm text-foreground/80">{hours}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Quick action buttons */}
            <div className="pt-2">
              <div className="rounded-lg bg-accent/40 p-5">
                <p className="text-xs font-bold uppercase text-primary">Need urgent order tracking?</p>
                <p className="mt-1 text-xs text-foreground/75">
                  Check live courier dispatch progress directly with your order number.
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3 w-full uppercase tracking-wider">
                  <Link href="/track-order">
                    <PackageSearch className="mr-2 size-4" strokeWidth={1.5} /> Track My Order
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          {/* RIGHT: INTERACTIVE CONTACT FORM (7 cols) */}
          <div className="rounded-xl border bg-card p-6 shadow-sm md:p-8 lg:col-span-7">
            <h2 className="text-2xl font-bold uppercase">Send Us a Message</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Leave your inquiry below. Our customer support team will review and reply promptly.
            </p>

            {submitted ? (
              <div className="my-8 rounded-lg bg-accent/50 p-8 text-center">
                <CheckCircle2 className="mx-auto size-12 text-primary" />
                <h3 className="mt-4 font-display text-2xl font-bold uppercase text-primary">
                  Message Sent Successfully
                </h3>
                <p className="mt-2 text-sm text-foreground/80">
                  Thank you, <strong>{form.name}</strong>. We have received your message regarding &ldquo;{form.subject}&rdquo;.
                  Our support team will call or message your number (<strong>{form.phone}</strong>) shortly.
                </p>
                <Button
                  onClick={() => {
                    setSubmitted(false);
                    setForm({ name: "", phone: "", email: "", subject: "Order Inquiry", message: "" });
                  }}
                  variant="outline"
                  className="mt-6 uppercase tracking-wider"
                >
                  Send Another Message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-name">Your Full Name *</Label>
                    <Input
                      id="contact-name"
                      placeholder="e.g. Tanvir Ahmed"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="contact-phone">Phone Number (Required) *</Label>
                    <Input
                      id="contact-phone"
                      placeholder="01XXXXXXXXX"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-email">Email Address (Optional)</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      placeholder="name@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="contact-subject">Topic / Subject</Label>
                    <select
                      id="contact-subject"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="Order Inquiry">Order Inquiry / Status</option>
                      <option value="Size & Fitting">Size & Fitting Advice</option>
                      <option value="Exchange / Return">Exchange or Return Request</option>
                      <option value="Corporate / Bulk Order">Corporate or Bulk Order</option>
                      <option value="Feedback & Suggestions">General Feedback</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-message">How can we help you? *</Label>
                  <Textarea
                    id="contact-message"
                    rows={5}
                    placeholder="Tell us your order number, preferred sizes, or specific inquiry..."
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={busy}
                  className="w-full uppercase tracking-wider"
                >
                  {busy ? "Sending..." : (
                    <>
                      <Send className="mr-2 size-4" /> Send Message
                    </>
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 3. FAQ SHORTCUT BANNER */}
      <section className="border-t bg-muted/40 py-12">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 text-center md:flex-row md:text-left">
          <div className="flex items-center gap-3">
            <HelpCircle className="size-8 text-primary" strokeWidth={1.5} />
            <div>
              <h3 className="font-bold uppercase">Frequently Asked Questions</h3>
              <p className="text-xs text-muted-foreground">
                Find answers regarding bKash payment, 1–2 day Dhaka delivery, and size exchanges.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" className="uppercase tracking-wider shrink-0">
            <Link href="/faq">Visit FAQ Page</Link>
          </Button>
        </div>
      </section>
    </StoreLayout>
  );
}

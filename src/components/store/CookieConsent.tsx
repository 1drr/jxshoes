"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Cookie, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const CONSENT_STORAGE_KEY = "meghro_cookie_consent";

export function CookieConsent() {
  const [mounted, setMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const consent = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!consent) {
        // Show after a brief delay so page renders smoothly
        const timer = setTimeout(() => setIsVisible(true), 1200);
        return () => clearTimeout(timer);
      }
    } catch {
      // In case localStorage is disabled or restricted
    }
  }, []);

  if (!mounted || !isVisible) return null;

  const handleAcceptAll = () => {
    try {
      localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({ status: "accepted", date: new Date().toISOString() })
      );
    } catch {}
    setIsVisible(false);
  };

  const handleAcceptNecessary = () => {
    try {
      localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({ status: "necessary_only", date: new Date().toISOString() })
      );
    } catch {}
    setIsVisible(false);
  };

  return (
    <aside
      aria-label="Cookie consent banner"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-xl animate-in fade-in slide-in-from-bottom-5 duration-300 md:bottom-6 md:left-6 md:mx-0"
    >
      <div className="relative rounded-xl border border-border/80 bg-background/95 p-5 shadow-2xl backdrop-blur-md">
        <button
          onClick={handleAcceptNecessary}
          className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
          aria-label="Close cookie consent banner"
        >
          <X className="size-4" />
        </button>

        <div className="flex items-start gap-3.5 pr-6">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
            <Cookie className="size-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              We respect your privacy
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              MEGHRO uses essential cookies to power your cart and anonymous analytics to improve your experience. Read our{" "}
              <Link
                href="/cookies"
                className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
              >
                Cookie Policy
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 pt-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleAcceptNecessary}
            className="text-xs uppercase tracking-wider"
          >
            Essential Only
          </Button>
          <Button
            size="sm"
            onClick={handleAcceptAll}
            className="text-xs uppercase tracking-wider shadow-sm"
          >
            Accept All
          </Button>
        </div>
      </div>
    </aside>
  );
}

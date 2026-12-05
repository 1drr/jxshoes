"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/lib/auth";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export default function AuthPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setBusy(false);
      const message =
        err instanceof Error
          ? err.name === "BackendNotConfiguredError"
            ? "Sign-in is unavailable: no data backend is configured."
            : err.message
          : "Sign-in failed. Please try again.";
      toast.error(message);
      return;
    }
    setBusy(false);
    router.push("/admin");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-primary px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg bg-card p-6 shadow-xl">
        <div className="-mx-6 -mt-6 mb-2 flex justify-center rounded-t-lg bg-primary py-2">
          <img
            src="/brand/logo-wide.png"
            alt={DEFAULT_BRAND_NAME}
            className="h-14"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = "none";
              const span = e.currentTarget.nextElementSibling as HTMLElement;
              if (span) span.style.display = "block";
            }}
          />
          <span className="hidden font-display text-4xl font-light tracking-[0.2em] text-primary-foreground">
            {DEFAULT_BRAND_NAME}
          </span>
        </div>
        <h1 className="text-center text-3xl font-bold uppercase">Admin sign in</h1>
        <div>
          <Label>Email</Label>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <Label>Password</Label>
          <Input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Please wait…" : "Sign in"}
        </Button>
      </form>
    </div>
  );
}

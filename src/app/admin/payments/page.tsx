"use client";

import { useEffect, useState } from "react";
import {
  Lock,
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Settings2,
  Unlock,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { siteUrl } from "@/lib/brand-defaults";
import { toast } from "sonner";

/* ------------------------------------------------------------------ */
/* Static catalog (visual identity only — credentials live in the vault) */
/* ------------------------------------------------------------------ */

interface PaymentGateway {
  id: string;
  name: string;
  type: string;
  badge: string;
  defaultMode: "production" | "sandbox";
  description: string;
  /** Editable vault fields (server masks key/secret values). */
  fields: readonly string[];
  needsCredentials: boolean;
}

const PAYMENT_GATEWAYS: PaymentGateway[] = [
  {
    id: "bkash_direct",
    name: "bKash Direct Merchant API",
    type: "Mobile Financial Services (MFS)",
    badge: "Official bKash Gateway",
    defaultMode: "production",
    fields: ["appKey", "appSecret", "username", "callbackUrl"],
    needsCredentials: true,
    description: "Tokenized checkout with instant transaction verification and automatic refund hooks.",
  },
  {
    id: "nagad_direct",
    name: "Nagad Enterprise PGW",
    type: "Mobile Financial Services (MFS)",
    badge: "Fast MFS",
    defaultMode: "production",
    fields: ["appKey", "appSecret", "callbackUrl"],
    needsCredentials: true,
    description: "Direct Nagad payment gateway supporting optical QR and instant callback IPN.",
  },
  {
    id: "sslcommerz",
    name: "SSLCommerz Multi-Card Hub",
    type: "Cards, Net Banking & MFS",
    badge: "Multi-Channel",
    defaultMode: "sandbox",
    fields: ["appKey", "appSecret", "callbackUrl"],
    needsCredentials: true,
    description: "Visa, Mastercard, Amex, UnionPay, and Bangladeshi Internet Banking aggregations.",
  },
  {
    id: "cod_engine",
    name: "Cash On Delivery (COD) Engine",
    type: "Cash Settlement",
    badge: "Nationwide Default",
    defaultMode: "production",
    fields: [],
    needsCredentials: false,
    description: "Nationwide Cash on Delivery with mandatory bKash advance delivery fee (BDT 70 / BDT 130).",
  },
];

/** Client mirror of the server-side masked-field set (vault.server.ts). */
const MASKED_FIELDS = new Set(["appKey", "appSecret"]);
const KEEP_HINT = "Leave blank to keep current";
const UNLOCK_TOKEN_KEY = "jxshoes_vault_unlock_token";
const FALLBACK_VAULT_MSG = "Vault key not configured on this server";

interface ScopeState {
  fields: Record<string, string | boolean>;
  /** boolean when known from the API; null = status unknown (e.g. not signed in). */
  configured: boolean | null;
}

/* Shared (component-independent) Supabase bearer header builder. */
const authHeaders = async (): Promise<Record<string, string>> => {
  const { data: s } = await supabase.auth.getSession();
  const token = s.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function AdminPaymentsPage() {
  const [selectedGateway, setSelectedGateway] = useState<PaymentGateway | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [unlockToken, setUnlockToken] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [unlockModal, setUnlockModal] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  /* Vault state: scope ("payment:<id>") → masked fields + honest configured flag. */
  const [vault, setVault] = useState<Record<string, ScopeState>>({});
  const [vaultError, setVaultError] = useState<string | null>(null);

  /* Configure dialog form state. */
  const [dialogValues, setDialogValues] = useState<Record<string, string>>({});
  const [dialogBase, setDialogBase] = useState<Record<string, string>>({});
  const [dialogMode, setDialogMode] = useState(true);
  const [saving, setSaving] = useState(false);

  /* Change PIN dialog state. */
  const [pinModal, setPinModal] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [changingPin, setChangingPin] = useState(false);
  /** True when the PIN modal is creating the first vault PIN (no current PIN yet). */
  const [pinSetup, setPinSetup] = useState(false);

  const scopeKey = (id: string) => `payment:${id}`;

  /* Load masked vault state for every gateway (parallel) on mount. */
  useEffect(() => {
    let cancelled = false;
    const stored = sessionStorage.getItem(UNLOCK_TOKEN_KEY);
    if (stored) {
      setUnlockToken(stored);
      setUnlocked(true);
    }
    (async () => {
      const headers = await authHeaders();
      await Promise.all(
        PAYMENT_GATEWAYS.map(async (g) => {
          if (!g.needsCredentials) {
            if (!cancelled) {
              setVault((v) => ({ ...v, [scopeKey(g.id)]: { fields: {}, configured: true } }));
            }
            return;
          }
          try {
            const res = await fetch(`/api/admin/vault?scope=${scopeKey(g.id)}`, { headers });
            const json = await res.json().catch(() => null);
            if (cancelled) return;
            if (!res.ok) {
              if (res.status === 503) setVaultError(json?.error || FALLBACK_VAULT_MSG);
              // Non-503 failures (e.g. expired session) leave the card visible
              // with an explicit "unknown" status instead of an eternal spinner.
              setVault((v) => ({
                ...v,
                [scopeKey(g.id)]: { fields: {}, configured: null },
              }));
              return;
            }
            setVault((v) => ({
              ...v,
              [scopeKey(g.id)]: {
                fields: (json?.fields ?? {}) as Record<string, string | boolean>,
                configured: Boolean(json?.configured),
              },
            }));
          } catch {
            if (!cancelled) setVaultError("Could not reach the vault service.");
          }
        }),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const lockVault = () => {
    setUnlocked(false);
    setUnlockToken(null);
    sessionStorage.removeItem(UNLOCK_TOKEN_KEY);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlocking(true);
    try {
      const res = await fetch("/api/admin/vault/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ pin }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setUnlockToken(json.unlockToken);
        sessionStorage.setItem(UNLOCK_TOKEN_KEY, json.unlockToken);
        setUnlocked(true);
        toast.success("Payment vault unlocked! Master API configuration enabled.");
        setUnlockModal(false);
        setPin("");
      } else if (res.status === 409 && json?.setupRequired) {
        // First use: no vault PIN exists yet — guide the admin to create one.
        toast.info(json?.error || "Create a master PIN to start using the vault.");
        setUnlockModal(false);
        setPin("");
        setPinSetup(true);
        setCurrentPin("");
        setNewPin("");
        setConfirmPin("");
        setPinModal(true);
      } else if (res.status === 429) {
        toast.error(json?.error || "Too many PIN attempts. Try again shortly.");
      } else if (res.status === 403) {
        toast.error(json?.error || "Incorrect PIN");
      } else {
        toast.error(json?.error || "Unlock failed. Please try again.");
      }
    } catch {
      toast.error("Could not reach the vault service.");
    } finally {
      setUnlocking(false);
    }
  };

  const openConfigure = (g: PaymentGateway) => {
    const scope = vault[scopeKey(g.id)];
    const values: Record<string, string> = {};
    for (const f of g.fields) {
      const v = scope?.fields?.[f];
      values[f] = typeof v === "string" ? v : "";
    }
    setDialogBase(values);
    setDialogValues(values);
    setDialogMode(String(scope?.fields?.mode ?? g.defaultMode) === "production");
    setSelectedGateway(g);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const g = selectedGateway;
    if (!g) return;
    if (!unlocked || !unlockToken) {
      toast.error("Settings locked. Unlock vault to make updates.");
      return;
    }
    setSaving(true);
    try {
      // Masked fields are only sent when the admin actually retyped them —
      // the "••••" mask itself is never written back to the vault.
      const fields: Record<string, string> = {};
      for (const f of g.fields) {
        const val = dialogValues[f] ?? "";
        if (MASKED_FIELDS.has(f)) {
          if (val && val !== (dialogBase[f] ?? "")) fields[f] = val;
        } else {
          fields[f] = val;
        }
      }
      fields.mode = dialogMode ? "production" : "sandbox";

      const res = await fetch("/api/admin/vault", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ scope: scopeKey(g.id), fields, unlockToken }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 403) {
        lockVault();
        setSelectedGateway(null);
        setUnlockModal(true);
        toast.error(json?.error || "Vault session expired. Unlock again to save.");
        return;
      }
      if (!res.ok) {
        toast.error(json?.error || "Save failed. Please try again.");
        return;
      }
      setVault((v) => ({
        ...v,
        [scopeKey(g.id)]: {
          fields: (json?.fields ?? {}) as Record<string, string | boolean>,
          configured: typeof json?.configured === "boolean" ? json.configured : null,
        },
      }));
      toast.success(`${g.name} credentials saved & encrypted.`);
      setSelectedGateway(null);
    } catch {
      toast.error("Could not reach the vault service.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length < 4 || newPin.length > 12) {
      toast.error("New PIN must be 4-12 characters.");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error("New PIN entries do not match.");
      return;
    }
    setChangingPin(true);
    try {
      // First-use enrollment sends only the new PIN — there is no current one.
      const res = await fetch("/api/admin/vault/pin", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify(pinSetup ? { newPin } : { currentPin, newPin }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        toast.success(pinSetup ? "Master PIN created. Unlock the vault with it." : "Master PIN updated.");
        setPinModal(false);
        setPinSetup(false);
        setCurrentPin("");
        setNewPin("");
        setConfirmPin("");
      } else {
        toast.error(json?.error || "PIN change failed.");
      }
    } catch {
      toast.error("Could not reach the vault service.");
    } finally {
      setChangingPin(false);
    }
  };

  const renderStatus = (g: PaymentGateway) => {
    const scope = vault[scopeKey(g.id)];
    if (!g.needsCredentials) {
      return (
        <span className="font-semibold text-muted-foreground flex items-center gap-1">
          <ShieldCheck className="size-3" /> No credentials required
        </span>
      );
    }
    if (vaultError) {
      return (
        <span className="font-semibold text-muted-foreground flex items-center gap-1">
          <AlertCircle className="size-3" /> Vault unavailable
        </span>
      );
    }
    if (!scope) {
      return (
        <span className="font-semibold text-muted-foreground flex items-center gap-1">
          <Loader2 className="size-3 animate-spin" /> Checking…
        </span>
      );
    }
    return scope.configured === true ? (
      <span className="font-semibold text-emerald-600 flex items-center gap-1">
        <CheckCircle2 className="size-3" /> Encrypted &amp; Active
      </span>
    ) : scope.configured === false ? (
      <span className="font-semibold text-muted-foreground flex items-center gap-1">
        <AlertCircle className="size-3" /> Awaiting credentials
      </span>
    ) : (
      <span className="font-semibold text-muted-foreground flex items-center gap-1">
        <AlertCircle className="size-3" /> Status unavailable
      </span>
    );
  };

  const modeLabel = (g: PaymentGateway) => {
    const scope = vault[scopeKey(g.id)];
    const mode = String(scope?.fields?.mode ?? g.defaultMode);
    return mode === "production" ? "Live Production" : "Sandbox Simulator";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold uppercase">Payment Gateways</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure merchant credentials, MFS direct API tokens, and COD advance safeguards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unlocked ? (
            <div className="flex items-center gap-2 rounded-md bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700">
              <Unlock className="size-4" /> Vault Decrypted
            </div>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setUnlockModal(true)}
              disabled={!!vaultError}
              className="text-xs uppercase tracking-wider"
            >
              <Lock className="mr-1.5 size-3.5" /> Unlock Vault
            </Button>
          )}
        </div>
      </div>

      {/* Encrypted Vault Security Notice */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-sm text-foreground">
                PCI-DSS Level 1 Encrypted Payment Vault
              </span>
              <span className="rounded bg-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary uppercase shrink-0">
                AES-256-GCM
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 max-w-xl leading-relaxed">
              Gateway credentials are AES-256-GCM encrypted at rest in the ops D1 database. Edits
              require the master PIN and unlock sessions expire server-side after 15 minutes.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setPinModal(true)}
            disabled={!!vaultError}
            className="text-xs uppercase tracking-wider"
          >
            <KeyRound className="size-3.5 mr-1" /> Change PIN
          </Button>
          {!unlocked && (
            <Button
              size="sm"
              onClick={() => setUnlockModal(true)}
              disabled={!!vaultError}
              className="uppercase tracking-wider shrink-0"
            >
              Authenticate Key
            </Button>
          )}
        </div>
      </div>

      {/* Vault key missing / service unavailable banner */}
      {vaultError && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
          <AlertCircle className="size-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-700 leading-relaxed">
            {vaultError}. Credential fields are read-only until the server vault is available.
          </p>
        </div>
      )}

      {/* Gateways Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PAYMENT_GATEWAYS.map((g) => (
          <div
            key={g.id}
            className="rounded-xl border bg-card p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition"
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg text-foreground">{g.name}</h3>
                    {!unlocked && <Lock className="size-3.5 text-muted-foreground" />}
                  </div>
                  <p className="text-xs text-muted-foreground">{g.type}</p>
                </div>
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-primary uppercase">
                  {g.badge}
                </span>
              </div>

              <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
                {g.description}
              </p>

              <div className="mt-4 pt-4 border-t space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mode:</span>
                  <span className="font-semibold uppercase text-primary">{modeLabel(g)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Encryption Status:</span>
                  {renderStatus(g)}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-muted-foreground">
                Callback: HTTPS IPN
              </span>
              <Button
                size="sm"
                variant="outline"
                className="text-xs uppercase tracking-wider"
                disabled={!g.needsCredentials || !!vaultError || !vault[scopeKey(g.id)]}
                onClick={() => openConfigure(g)}
              >
                <Settings2 className="size-3.5 mr-1" /> Configure Credentials
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Gateway Config Dialog */}
      <Dialog open={!!selectedGateway} onOpenChange={(o) => !o && setSelectedGateway(null)}>
        <DialogContent className="max-w-lg sm:rounded-xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="font-display text-2xl uppercase">
                {selectedGateway?.name} Settings
              </DialogTitle>
              {!unlocked && (
                <span className="flex items-center gap-1 text-xs text-amber-600 font-semibold">
                  <Lock className="size-3.5" /> Read Only
                </span>
              )}
            </div>
          </DialogHeader>

          {selectedGateway && (
            <form onSubmit={handleSave} className="space-y-4 pt-2">
              {selectedGateway.fields.map((field) => {
                const masked = MASKED_FIELDS.has(field);
                const label =
                  field === "appKey"
                    ? "Merchant App Key / Store ID"
                    : field === "appSecret"
                      ? "Merchant Secret Key"
                      : field === "username"
                        ? "API Username / Account Number"
                        : "Webhook / IPN Callback URL";
                const placeholder = masked
                  ? KEEP_HINT
                  : field === "username"
                    ? "Enter MFS username or account number..."
                    : siteUrl("api/payments/callback");
                return (
                  <div key={field}>
                    <Label>{label}</Label>
                    <Input
                      value={dialogValues[field] ?? ""}
                      onChange={(e) =>
                        setDialogValues((v) => ({ ...v, [field]: e.target.value }))
                      }
                      placeholder={placeholder}
                      type={field === "appSecret" ? "password" : "text"}
                      disabled={!unlocked}
                      className="bg-card font-mono text-xs"
                    />
                    {masked && (
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Stored value is masked. Type a new key to replace it.
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/20">
                <div>
                  <p className="text-xs font-semibold">Production Live Environment</p>
                  <p className="text-[10px] text-muted-foreground">Switch to test sandbox mode for simulated checkouts.</p>
                </div>
                <Switch
                  checked={dialogMode}
                  onCheckedChange={setDialogMode}
                  disabled={!unlocked}
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setSelectedGateway(null)}>
                  Close
                </Button>
                <Button type="submit" disabled={!unlocked || saving} className="uppercase tracking-wider text-xs">
                  {saving ? "Saving…" : "Save Gateway"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Unlock Vault Modal */}
      <Dialog open={unlockModal} onOpenChange={setUnlockModal}>
        <DialogContent className="max-w-sm sm:rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">Security Key Verification</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUnlock} className="space-y-4 pt-2">
            <p className="text-xs text-muted-foreground">
              Enter the admin master PIN to unlock payment gateway credentials. Unlock sessions
              expire automatically after 15 minutes.
            </p>
            <div>
              <Label>Security PIN</Label>
              <Input
                type="password"
                placeholder="Enter PIN..."
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                autoFocus
                required
              />
            </div>
            <Button type="submit" disabled={unlocking} className="w-full uppercase tracking-wider text-xs">
              {unlocking ? "Verifying…" : (<><Unlock className="size-4 mr-1.5" /> Unlock Vault</>)}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Change / Create PIN Modal */}
      <Dialog open={pinModal} onOpenChange={(o) => { setPinModal(o); if (!o) setPinSetup(false); }}>
        <DialogContent className="max-w-sm sm:rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">
              {pinSetup ? "Create Master PIN" : "Change Master PIN"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleChangePin} className="space-y-4 pt-2">
            <p className="text-xs text-muted-foreground">
              {pinSetup
                ? "No vault PIN exists yet — create one to secure the encrypted credential vault. It is stored as a salted PBKDF2 hash, never in plain text."
                : "The PIN is stored as a salted PBKDF2 hash in the ops database — never in plain text."}
            </p>
            {!pinSetup && (
              <div>
                <Label>Current PIN</Label>
                <Input
                  type="password"
                  placeholder="Enter current PIN..."
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            )}
            <div>
              <Label>New PIN (4-12 characters)</Label>
              <Input
                type="password"
                placeholder="Enter new PIN..."
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                minLength={4}
                maxLength={12}
                required
              />
            </div>
            <div>
              <Label>Confirm New PIN</Label>
              <Input
                type="password"
                placeholder="Repeat new PIN..."
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={changingPin} className="w-full uppercase tracking-wider text-xs">
              {changingPin ? "Updating…" : (<><KeyRound className="size-4 mr-1.5" /> Update PIN</>)}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

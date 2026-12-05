"use client";

import { useEffect, useState } from "react";
import {
  Lock,
  ShieldAlert,
  CheckCircle2,
  Settings2,
  AlertCircle,
  Unlock,
  KeyRound,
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

interface CourierService {
  id: string;
  name: string;
  badge: string;
  coverage: string;
  logo: string;
  notes: string;
  defaultWebhookUrl: string;
  defaultAutoDispatch: boolean;
}

const COURIER_SERVICES: CourierService[] = [
  {
    id: "steadfast",
    name: "Steadfast Courier",
    badge: "Official Recommended",
    coverage: "64 Districts · Same Day Pickup in Dhaka",
    logo: "ST",
    defaultWebhookUrl: siteUrl("api/webhooks/steadfast"),
    defaultAutoDispatch: true,
    notes: "Native API v1.0 endpoint with automated parcel tracking and COD balance reconciliation.",
  },
  {
    id: "pathao",
    name: "Pathao Express Logistics",
    badge: "Fast Metro",
    coverage: "Dhaka & Major City Corporations",
    logo: "PT",
    defaultWebhookUrl: siteUrl("api/webhooks/pathao"),
    defaultAutoDispatch: false,
    notes: "Pathao Merchant Gateway with instant rider dispatch and on-demand return requests.",
  },
  {
    id: "redx",
    name: "RedX Delivery Solutions",
    badge: "Nationwide Hubs",
    coverage: "All Upazilas Across Bangladesh",
    logo: "RX",
    defaultWebhookUrl: siteUrl("api/webhooks/redx"),
    defaultAutoDispatch: false,
    notes: "Direct integration with RedX Enterprise consignment and doorstep exchange swaps.",
  },
  {
    id: "paperfly",
    name: "Paperfly Wings",
    badge: "Doorstep Reach",
    coverage: "Union & Remote Upazila Delivery",
    logo: "PF",
    defaultWebhookUrl: siteUrl("api/webhooks/paperfly"),
    defaultAutoDispatch: false,
    notes: "High-volume B2C courier service for remote district shipments.",
  },
];

/** Editable vault fields per courier (server masks key/secret values). */
const COURIER_FIELDS = ["apiKey", "secretKey", "storeId", "webhookUrl"] as const;

/** Client mirror of the server-side masked-field set (vault.server.ts). */
const MASKED_FIELDS = new Set(["apiKey", "secretKey"]);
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

export default function AdminCourierPage() {
  const [selectedCourier, setSelectedCourier] = useState<CourierService | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [unlockToken, setUnlockToken] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [unlockModal, setUnlockModal] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  /* Vault state: scope ("courier:<id>") → masked fields + honest configured flag. */
  const [vault, setVault] = useState<Record<string, ScopeState>>({});
  const [vaultError, setVaultError] = useState<string | null>(null);

  /* Configure dialog form state. */
  const [dialogValues, setDialogValues] = useState<Record<string, string>>({});
  const [dialogBase, setDialogBase] = useState<Record<string, string>>({});
  const [dialogAutoDispatch, setDialogAutoDispatch] = useState(false);
  const [saving, setSaving] = useState(false);

  /* Change PIN dialog state. */
  const [pinModal, setPinModal] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [changingPin, setChangingPin] = useState(false);
  /** True when the PIN modal is creating the first vault PIN (no current PIN yet). */
  const [pinSetup, setPinSetup] = useState(false);

  const scopeKey = (id: string) => `courier:${id}`;

  /* Load masked vault state for every courier (parallel) on mount. */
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
        COURIER_SERVICES.map(async (c) => {
          try {
            const res = await fetch(`/api/admin/vault?scope=${scopeKey(c.id)}`, { headers });
            const json = await res.json().catch(() => null);
            if (cancelled) return;
            if (!res.ok) {
              if (res.status === 503) setVaultError(json?.error || FALLBACK_VAULT_MSG);
              // Non-503 failures (e.g. expired session) leave the card visible
              // with an explicit "unknown" status instead of an eternal spinner.
              setVault((v) => ({
                ...v,
                [scopeKey(c.id)]: { fields: {}, configured: null },
              }));
              return;
            }
            setVault((v) => ({
              ...v,
              [scopeKey(c.id)]: {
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
        toast.success("Security vault unlocked! You can now edit integration credentials.");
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

  const openConfigure = (c: CourierService) => {
    const scope = vault[scopeKey(c.id)];
    const values: Record<string, string> = {};
    for (const f of COURIER_FIELDS) {
      const v = scope?.fields?.[f];
      values[f] = typeof v === "string" && v !== "" ? v : f === "webhookUrl" ? c.defaultWebhookUrl : "";
    }
    setDialogBase(values);
    setDialogValues(values);
    const storedAuto = scope?.fields?.autoDispatch;
    setDialogAutoDispatch(typeof storedAuto === "boolean" ? storedAuto : c.defaultAutoDispatch);
    setSelectedCourier(c);
  };

  const handleSaveCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = selectedCourier;
    if (!c) return;
    if (!unlocked || !unlockToken) {
      toast.error("Courier configuration is locked. Please unlock with master PIN.");
      return;
    }
    setSaving(true);
    try {
      // Masked fields are only sent when the admin actually retyped them —
      // the "••••" mask itself is never written back to the vault.
      const fields: Record<string, string | boolean> = {
        autoDispatch: dialogAutoDispatch,
      };
      for (const f of COURIER_FIELDS) {
        const val = dialogValues[f] ?? "";
        if (MASKED_FIELDS.has(f)) {
          if (val && val !== (dialogBase[f] ?? "")) fields[f] = val;
        } else {
          fields[f] = val;
        }
      }

      const res = await fetch("/api/admin/vault", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ scope: scopeKey(c.id), fields, unlockToken }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 403) {
        lockVault();
        setSelectedCourier(null);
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
        [scopeKey(c.id)]: {
          fields: (json?.fields ?? {}) as Record<string, string | boolean>,
          configured: typeof json?.configured === "boolean" ? json.configured : null,
        },
      }));
      toast.success(`${c.name} settings saved & encrypted.`);
      setSelectedCourier(null);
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

  const renderStatus = (c: CourierService) => {
    const scope = vault[scopeKey(c.id)];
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
      <span className="font-semibold capitalize text-primary flex items-center gap-1">
        <CheckCircle2 className="size-3 text-emerald-600" /> Connected (Active)
      </span>
    ) : scope.configured === false ? (
      <span className="font-semibold text-muted-foreground flex items-center gap-1">
        <AlertCircle className="size-3" /> Ready to connect
      </span>
    ) : (
      <span className="font-semibold text-muted-foreground flex items-center gap-1">
        <AlertCircle className="size-3" /> Status unavailable
      </span>
    );
  };

  const autoDispatchLabel = (c: CourierService) => {
    const stored = vault[scopeKey(c.id)]?.fields?.autoDispatch;
    const enabled = typeof stored === "boolean" ? stored : c.defaultAutoDispatch;
    return enabled ? "Enabled on Confirmation" : "Manual Dispatch";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold uppercase">Courier Integrations</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automated consignment booking, live tracking sync, and delivery reconciliation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unlocked ? (
            <div className="flex items-center gap-2 rounded-md bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700">
              <Unlock className="size-4" /> Vault Unlocked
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

      {/* Security Gated Lock Notice */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
            <Lock className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-sm text-foreground">
                Courier API Dispatch Engine · Security Protected
              </span>
              <span className="rounded bg-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary uppercase shrink-0">
                AES-256-GCM
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 max-w-xl leading-relaxed">
              Courier credentials are AES-256-GCM encrypted at rest in the ops D1 database, and
              automated consignment dispatching stays role-gated. Edits require the master PIN;
              unlock sessions expire server-side after 15 minutes.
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
          <ShieldAlert className="size-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-700 leading-relaxed">
            {vaultError}. Credential fields are read-only until the server vault is available.
          </p>
        </div>
      )}

      {/* Courier Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {COURIER_SERVICES.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border bg-card p-6 shadow-xs flex flex-col justify-between hover:shadow-md transition"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="size-12 rounded-lg bg-primary/10 text-primary font-display font-bold text-xl flex items-center justify-center">
                    {c.logo}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-foreground">{c.name}</h3>
                    <p className="text-xs text-muted-foreground">{c.coverage}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-primary uppercase">
                    {c.badge}
                  </span>
                  {!unlocked && <Lock className="size-3.5 text-muted-foreground" />}
                </div>
              </div>

              <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
                {c.notes}
              </p>

              <div className="mt-4 pt-4 border-t space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status:</span>
                  {renderStatus(c)}
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Auto Consignment:</span>
                  <span className="font-semibold">{autoDispatchLabel(c)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-muted-foreground">
                API Endpoint: v1.2 REST
              </span>
              <Button
                size="sm"
                variant="outline"
                className="text-xs uppercase tracking-wider"
                disabled={!!vaultError || !vault[scopeKey(c.id)]}
                onClick={() => openConfigure(c)}
              >
                <Settings2 className="size-3.5 mr-1" /> Configure Settings
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Courier Config Dialog */}
      <Dialog open={!!selectedCourier} onOpenChange={(o) => !o && setSelectedCourier(null)}>
        <DialogContent className="max-w-lg sm:rounded-xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="font-display text-2xl uppercase">
                {selectedCourier?.name} Configuration
              </DialogTitle>
              {!unlocked && (
                <span className="flex items-center gap-1 text-xs text-amber-600 font-semibold">
                  <Lock className="size-3.5" /> Read Only
                </span>
              )}
            </div>
          </DialogHeader>

          {selectedCourier && (
            <form onSubmit={handleSaveCourier} className="space-y-4 pt-2">
              <div>
                <Label>API Key / Client ID</Label>
                <Input
                  value={dialogValues.apiKey ?? ""}
                  onChange={(e) => setDialogValues((v) => ({ ...v, apiKey: e.target.value }))}
                  placeholder={KEEP_HINT}
                  disabled={!unlocked}
                  type={unlocked ? "text" : "password"}
                  className="bg-card font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Stored value is masked. Type a new key to replace it.
                </p>
              </div>

              <div>
                <Label>Secret Token / Hash Key</Label>
                <Input
                  value={dialogValues.secretKey ?? ""}
                  onChange={(e) => setDialogValues((v) => ({ ...v, secretKey: e.target.value }))}
                  placeholder={KEEP_HINT}
                  disabled={!unlocked}
                  type="password"
                  className="bg-card font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Stored value is masked. Type a new token to replace it.
                </p>
              </div>

              <div>
                <Label>Pickup Warehouse / Store ID</Label>
                <Input
                  value={dialogValues.storeId ?? ""}
                  onChange={(e) => setDialogValues((v) => ({ ...v, storeId: e.target.value }))}
                  placeholder="e.g. JXSHOES_DHAKA_HUB_01"
                  disabled={!unlocked}
                  className="bg-card text-xs"
                />
              </div>

              <div>
                <Label>Webhook Notification URL</Label>
                <Input
                  value={dialogValues.webhookUrl ?? ""}
                  onChange={(e) => setDialogValues((v) => ({ ...v, webhookUrl: e.target.value }))}
                  placeholder={selectedCourier.defaultWebhookUrl}
                  disabled={!unlocked}
                  className="bg-card text-xs"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Courier server sends delivery events (Dispatched, Out for delivery, Delivered) to this URL.
                </p>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/20">
                <div>
                  <p className="text-xs font-semibold">Auto-generate parcel on order confirm</p>
                  <p className="text-[10px] text-muted-foreground">Creates booking immediately when admin confirms order.</p>
                </div>
                <Switch
                  checked={dialogAutoDispatch}
                  onCheckedChange={setDialogAutoDispatch}
                  disabled={!unlocked}
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setSelectedCourier(null)}>
                  Close
                </Button>
                <Button type="submit" disabled={!unlocked || saving} className="uppercase tracking-wider text-xs">
                  {saving ? "Saving…" : "Save Changes"}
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
              Enter the admin master PIN to unlock credential modification. Unlock sessions expire
              automatically after 15 minutes.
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
              {unlocking ? "Verifying…" : (<><Unlock className="size-4 mr-1.5" /> Unlock Settings</>)}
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

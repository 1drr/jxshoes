"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Ticket, Power, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { taka } from "@/lib/store";

type Coupon = {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  active: boolean;
  created_at: string;
};

type Draft = {
  id?: string;
  code: string;
  type: "percent" | "fixed";
  value: string;
  min_subtotal: string;
  max_discount: string;
  usage_limit: string;
  expires_at: string;
  active: boolean;
};

const empty: Draft = {
  code: "",
  type: "percent",
  value: "",
  min_subtotal: "0",
  max_discount: "",
  usage_limit: "",
  expires_at: "",
  active: true,
};

export default function AdminCouponsPage() {
  const qc = useQueryClient();
  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: async () => {
      const { data, error } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data as Coupon[];
    },
  });

  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");

  const visible = coupons.filter((c) => !q || c.code.includes(q.trim().toUpperCase()));

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-coupons"] });

  const edit = (c: Coupon) =>
    setDraft({
      id: c.id,
      code: c.code,
      type: c.type,
      value: String(c.value),
      min_subtotal: String(c.min_subtotal),
      max_discount: c.max_discount != null ? String(c.max_discount) : "",
      usage_limit: c.usage_limit != null ? String(c.usage_limit) : "",
      expires_at: c.expires_at ? c.expires_at.slice(0, 10) : "",
      active: c.active,
    });

  const save = async () => {
    if (!draft) return;
    const code = draft.code.trim().toUpperCase();
    const value = Number(draft.value);
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
      toast.error("Code must be 3–30 chars: A–Z, 0–9, - or _");
      return;
    }
    if (!Number.isFinite(value) || value <= 0 || (draft.type === "percent" && value > 100)) {
      toast.error(draft.type === "percent" ? "Percent must be 1–100" : "Discount amount must be greater than 0");
      return;
    }
    const minSub = Number(draft.min_subtotal || 0);
    if (!Number.isFinite(minSub) || minSub < 0) {
      toast.error("Minimum subtotal must be 0 or more");
      return;
    }
    setBusy(true);
    const row = {
      code,
      type: draft.type,
      value,
      min_subtotal: minSub,
      max_discount: draft.max_discount ? Number(draft.max_discount) : null,
      usage_limit: draft.usage_limit ? Number(draft.usage_limit) : null,
      expires_at: draft.expires_at ? new Date(`${draft.expires_at}T23:59:59+06:00`).toISOString() : null,
      active: draft.active,
    };
    const { error } = draft.id
      ? await supabase.from("coupons").update(row).eq("id", draft.id)
      : await supabase.from("coupons").insert(row);
    setBusy(false);
    if (error) {
      toast.error(error.code === "23505" ? "This coupon code already exists" : error.message);
      return;
    }
    toast.success("Coupon saved");
    setDraft(null);
    refresh();
  };

  const toggle = async (c: Coupon) => {
    const { error } = await supabase.from("coupons").update({ active: !c.active }).eq("id", c.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(c.active ? `${c.code} disabled` : `${c.code} enabled`);
    refresh();
  };

  const del = async (c: Coupon) => {
    if (!confirm(`Delete coupon ${c.code}? Used count: ${c.used_count}`)) return;
    const { error } = await supabase.from("coupons").delete().eq("id", c.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-xs font-bold tracking-[0.2em] text-primary uppercase bg-primary/10 px-2 py-0.5 rounded">
              Marketing
            </span>
          </div>
          <h1 className="text-4xl font-bold uppercase mt-1">Coupons</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Server-validated discounts — checkout can never trust the client, only these rows.
          </p>
        </div>
        <Button onClick={() => setDraft({ ...empty })} className="uppercase tracking-wider font-semibold text-xs h-9 px-4">
          <Plus className="mr-1.5 size-4" /> Add Coupon
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-y border-border py-4 text-sm bg-card px-4 rounded-lg">
        <strong className="text-primary font-bold">{coupons.filter((c) => c.active).length} Active</strong>
        <span className="text-muted-foreground">{coupons.length} total</span>
        <div className="sm:ml-auto relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Search code…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-40 md:w-52 bg-muted/40 text-xs h-8 pl-7"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((c) => (
          <div key={c.id} className={`rounded-xl bg-card p-4 shadow-xs border ${c.active ? "border-border" : "border-dashed border-border opacity-75"}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Ticket className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono font-bold text-foreground truncate">{c.code}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {c.type === "percent" ? `${Number(c.value)}% off` : `${taka(c.value)} off`}
                    {c.min_subtotal > 0 && ` · min ${taka(c.min_subtotal)}`}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  c.active ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"
                }`}
              >
                {c.active ? "Active" : "Paused"}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-md bg-muted/50 py-1.5">
                <p className="font-bold text-foreground">{c.used_count}{c.usage_limit != null ? `/${c.usage_limit}` : ""}</p>
                <p className="text-muted-foreground">Redeemed</p>
              </div>
              <div className="rounded-md bg-muted/50 py-1.5">
                <p className="font-bold text-foreground">{c.max_discount != null ? taka(c.max_discount) : "—"}</p>
                <p className="text-muted-foreground">Max cap</p>
              </div>
              <div className="rounded-md bg-muted/50 py-1.5">
                <p className="font-bold text-foreground">
                  {c.expires_at ? new Date(c.expires_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "No expiry"}
                </p>
                <p className="text-muted-foreground">Expires</p>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 border-t pt-3">
              <Button size="sm" variant="outline" className="h-7 text-xs font-semibold px-2.5" onClick={() => edit(c)}>
                <Pencil className="size-3 mr-1" /> Edit
              </Button>
              <Button size="sm" variant="ghost" className="h-7 text-xs px-2" onClick={() => toggle(c)}>
                <Power className="size-3.5 mr-1" /> {c.active ? "Pause" : "Enable"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs px-2 ml-auto text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => del(c)}
                aria-label={`Delete ${c.code}`}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      {!isLoading && !visible.length && (
        <p className="mt-8 text-center text-muted-foreground">No coupons {q ? "match the search" : "yet"}.</p>
      )}

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-w-md bg-card border-border sm:rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">{draft?.id ? "Edit Coupon" : "New Coupon"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-bold">Code</Label>
                  <Input
                    value={draft.code}
                    onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                    placeholder="WELCOME15"
                    className="mt-1 font-mono uppercase"
                    maxLength={30}
                    disabled={!!draft.id}
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold">Type</Label>
                  <select
                    className="mt-1 w-full rounded-md border border-border bg-card p-2 text-sm h-9"
                    value={draft.type}
                    onChange={(e) => setDraft({ ...draft, type: e.target.value as "percent" | "fixed" })}
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="fixed">Fixed (BDT)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-bold">{draft.type === "percent" ? "Percent (1–100)" : "Amount (BDT)"}</Label>
                  <Input type="number" min="1" value={draft.value} onChange={(e) => setDraft({ ...draft, value: e.target.value })} className="mt-1" placeholder="10" />
                </div>
                <div>
                  <Label className="text-xs font-bold">Min subtotal (BDT)</Label>
                  <Input type="number" min="0" value={draft.min_subtotal} onChange={(e) => setDraft({ ...draft, min_subtotal: e.target.value })} className="mt-1" placeholder="0" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-bold">Max discount cap (BDT, opt)</Label>
                  <Input type="number" min="0" value={draft.max_discount} onChange={(e) => setDraft({ ...draft, max_discount: e.target.value })} className="mt-1" placeholder="e.g. 300" />
                </div>
                <div>
                  <Label className="text-xs font-bold">Usage limit (opt)</Label>
                  <Input type="number" min="1" value={draft.usage_limit} onChange={(e) => setDraft({ ...draft, usage_limit: e.target.value })} className="mt-1" placeholder="Unlimited" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <Label className="text-xs font-bold">Expires on (opt)</Label>
                  <Input type="date" value={draft.expires_at} onChange={(e) => setDraft({ ...draft, expires_at: e.target.value })} className="mt-1" />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pb-2">
                  <Switch checked={draft.active} onCheckedChange={(v) => setDraft({ ...draft, active: v })} /> Active
                </label>
              </div>
              <div className="flex justify-end gap-2 border-t pt-3">
                <Button variant="ghost" size="sm" onClick={() => setDraft(null)} className="text-xs uppercase">
                  Cancel
                </Button>
                <Button onClick={save} disabled={busy} className="uppercase tracking-wider font-bold text-xs h-9 px-6">
                  {busy ? "Saving…" : "Save Coupon"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

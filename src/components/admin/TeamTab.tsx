"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, ShieldCheck, UserCog, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

type TeamMember = {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  lastSignInAt: string | null;
  role: "admin" | "moderator" | "user";
};

const ROLE_LABEL: Record<TeamMember["role"], string> = {
  admin: "Admin — full access",
  moderator: "Moderator — orders & dispatch only",
  user: "Customer",
};

/** Authenticated fetch helper — attaches the current session's Bearer token. */
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error ?? `Request failed (${res.status})`);
  return json as T;
}

export function TeamTab() {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({ fullName: "", email: "", role: "moderator" as TeamMember["role"], tempPassword: "" });

  const { data, isLoading, error } = useQuery({
    queryKey: ["team-users"],
    queryFn: () => api<{ users: TeamMember[] }>("/api/admin/users"),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["team-users"] });

  const create = async () => {
    setBusy(true);
    try {
      await api("/api/admin/users", {
        method: "POST",
        body: JSON.stringify(draft),
      });
      toast.success(`${draft.email} created as ${draft.role}`);
      setCreateOpen(false);
      setDraft({ fullName: "", email: "", role: "moderator", tempPassword: "" });
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (m: TeamMember, role: TeamMember["role"]) => {
    if (role === m.role) return;
    if (!confirm(`Change ${m.email}'s role from ${m.role} to ${role}?`)) return;
    try {
      await api("/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({ userId: m.id, role }),
      });
      toast.success(`${m.email} is now ${role}`);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const users = data?.users ?? [];
  const admins = users.filter((u) => u.role === "admin");
  const moderators = users.filter((u) => u.role === "moderator");

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl uppercase tracking-wider text-foreground flex items-center gap-2">
              <Users className="size-5 text-primary" /> Team &amp; Roles
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Moderators can only see Orders &amp; Dispatch — the database blocks everything else (RLS-guarded).
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="uppercase tracking-wider font-semibold text-xs h-9 px-4">
            <Plus className="mr-1.5 size-4" /> Add Member
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-full bg-primary/10 px-3 py-1 font-bold text-primary">{admins.length} Admin</span>
          <span className="rounded-full bg-secondary px-3 py-1 font-semibold text-secondary-foreground">{moderators.length} Moderator</span>
          <span className="rounded-full bg-muted px-3 py-1 font-semibold text-muted-foreground">{users.length} Total accounts</span>
        </div>

        {isLoading && <p className="mt-4 text-sm text-muted-foreground">Loading team…</p>}
        {error && <p className="mt-4 text-sm text-destructive">{(error as Error).message}</p>}

        <div className="mt-4 space-y-2 max-h-96 overflow-y-auto pr-1">
          {users.map((m) => (
            <div key={m.id} className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border bg-background/50 px-3.5 py-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${m.role === "admin" ? "bg-primary/10 text-primary" : m.role === "moderator" ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {m.role === "admin" ? <ShieldCheck className="size-4" /> : m.role === "moderator" ? <UserCog className="size-4" /> : <Users className="size-4" />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">{m.fullName || m.email}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {m.email} · last login {m.lastSignInAt ? new Date(m.lastSignInAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "never"}
                  </p>
                </div>
              </div>
              <select
                aria-label={`Role for ${m.email}`}
                className="h-8 rounded-md border border-border bg-card px-2 text-xs font-semibold"
                value={m.role}
                onChange={(e) => changeRole(m, e.target.value as TeamMember["role"])}
              >
                <option value="admin">Admin</option>
                <option value="moderator">Moderator</option>
                <option value="user">Customer</option>
              </select>
            </div>
          ))}
        </div>
        {!isLoading && !users.length && (
          <p className="mt-4 text-sm text-muted-foreground">No accounts found.</p>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md bg-card border-border sm:rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">Add Team Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-1">
            <div>
              <Label className="text-xs font-bold">Full name</Label>
              <Input value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} className="mt-1" placeholder="e.g. Rahim Uddin" />
            </div>
            <div>
              <Label className="text-xs font-bold">Email</Label>
              <Input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className="mt-1" placeholder="member@example.com" />
            </div>
            <div>
              <Label className="text-xs font-bold">Role</Label>
              <select
                className="mt-1 w-full rounded-md border border-border bg-card p-2 text-sm h-9"
                value={draft.role}
                onChange={(e) => setDraft({ ...draft, role: e.target.value as TeamMember["role"] })}
              >
                <option value="moderator">Moderator — orders &amp; dispatch only</option>
                <option value="admin">Admin — full access</option>
              </select>
            </div>
            <div>
              <Label className="text-xs font-bold">Temporary password (min 8 chars)</Label>
              <Input value={draft.tempPassword} onChange={(e) => setDraft({ ...draft, tempPassword: e.target.value })} className="mt-1" placeholder="Share with the member securely" />
              <p className="mt-1 text-[11px] text-muted-foreground">They can change it later from the auth page&apos;s password reset.</p>
            </div>
            <div className="flex justify-end gap-2 border-t pt-3">
              <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)} className="text-xs uppercase">Cancel</Button>
              <Button onClick={create} disabled={busy || !draft.email || draft.tempPassword.length < 8} className="uppercase tracking-wider font-bold text-xs h-9 px-6">
                {busy ? "Creating…" : "Create Member"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <p className="text-[11px] text-muted-foreground">{ROLE_LABEL.moderator}</p>
    </div>
  );
}

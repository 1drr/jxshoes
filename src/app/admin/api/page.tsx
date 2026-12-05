"use client";

import { useState } from "react";
import { ShieldCheck, Terminal, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function AdminApiPage() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  /*
   * NOTE: API keys shown here are masked placeholder entries. Real programmatic
   * keys are provisioned server-side (Workers secrets) — they are never shipped
   * to the client bundle, and there is deliberately no client-side PIN gate:
   * a browser-side "vault" cannot keep secrets from the user it runs for.
   */
  const [apiKeys] = useState([
    {
      id: "key_live_1",
      name: "Production Storefront Key",
      prefix: "meghro_live_9a8f2...",
      created: "12 Oct 2026",
      status: "active",
      type: "Production",
    },
    {
      id: "key_test_1",
      name: "ERP & POS Sync Sandbox",
      prefix: "meghro_test_4b1c8...",
      created: "16 Oct 2026",
      status: "active",
      type: "Sandbox",
    },
  ]);

  const webhooks = [
    { event: "order.created", desc: "Triggered whenever a shopper completes checkout", status: "Active" },
    { event: "order.confirmed", desc: "Triggered when payment is verified and order confirmed", status: "Active" },
    { event: "order.dispatched", desc: "Triggered when courier consignment is generated", status: "Active" },
    { event: "inventory.low_stock", desc: "Triggered when product inventory falls below threshold", status: "Active" },
  ];

  const copyKey = (key: string, id: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(id);
    toast.success("Masked key prefix copied to clipboard!");
    setTimeout(() => setCopiedKey(null), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold uppercase">Developer &amp; Webhooks</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            REST API credentials, automated webhook endpoints, and ERP synchronization.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-md bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700">
            <ShieldCheck className="size-4" /> Server-Side Keys
          </div>
        </div>
      </div>

      {/* Security Lock Notice */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-foreground">
                REST API Authorization &amp; HMAC Signature Protection
              </span>
              <span className="rounded bg-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary uppercase">
                Gated Tier
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 max-w-xl leading-relaxed">
              API keys allow programmatic access to order data, inventory counts, and customer registries. Production keys are provisioned server-side as encrypted Workers secrets and are always masked here.
            </p>
          </div>
        </div>
      </div>

      {/* API Keys Table */}
      <div className="rounded-xl border bg-card p-6 shadow-xs">
        <h2 className="font-display text-2xl font-bold uppercase text-foreground">
          Active API Keys
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-muted/30 font-semibold uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Key Name</th>
                <th className="p-3">Type</th>
                <th className="p-3">API Token</th>
                <th className="p-3">Created</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {apiKeys.map((k) => (
                <tr key={k.id} className="hover:bg-muted/10">
                  <td className="p-3 font-semibold text-foreground">{k.name}</td>
                  <td className="p-3">
                    <span className="rounded bg-accent px-2 py-0.5 text-[10px] font-bold text-primary uppercase">
                      {k.type}
                    </span>
                  </td>
                  <td className="p-3 font-mono">
                    {k.prefix}
                  </td>
                  <td className="p-3 text-muted-foreground">{k.created}</td>
                  <td className="p-3 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs"
                      onClick={() => copyKey(k.prefix, k.id)}
                    >
                      {copiedKey === k.id ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Webhooks Section */}
      <div className="rounded-xl border bg-card p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-foreground">
              Webhook Subscriptions
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live HTTP POST dispatchers secured with HMAC SHA-256 signatures.
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
            Dispatcher Active
          </span>
        </div>

        <div className="mt-4 divide-y border rounded-lg">
          {webhooks.map((w, idx) => (
            <div key={idx} className="p-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs font-bold text-primary">{w.event}</p>
                <p className="text-xs text-muted-foreground">{w.desc}</p>
              </div>
              <span className="text-[11px] font-semibold text-emerald-600">
                {w.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Sample cURL Request */}
      <div className="rounded-xl border bg-card p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Terminal className="size-4 text-primary" />
          <h3 className="font-bold text-sm">Example cURL Request</h3>
        </div>
        <div className="rounded-lg bg-zinc-950 p-4 font-mono text-xs text-zinc-200 overflow-x-auto">
          <code>
            curl -X GET https://api.meghro.com/v1/orders \<br />
            &nbsp;&nbsp;-H &quot;Authorization: Bearer meghro_live_••••••••••••&quot; \<br />
            &nbsp;&nbsp;-H &quot;Content-Type: application/json&quot;
          </code>
        </div>
      </div>
    </div>
  );
}

"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Printer, ExternalLink, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { ORDER_STATUSES, eventLabel, statusClass } from "@/lib/admin";
import { taka } from "@/lib/store";
import { OrderInvoiceModal, type InvoiceOrder } from "@/components/admin/OrderInvoiceModal";

const payClass: Record<string, string> = {
  unpaid: "bg-destructive/15 text-destructive",
  submitted: "bg-accent text-accent-foreground",
  verified: "bg-primary text-primary-foreground",
};
const payLabel: Record<string, string> = {
  unpaid: "Not paid",
  submitted: "Sent (check)",
  verified: "Paid",
};

function OrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [payFilter, setPayFilter] = useState("all");
  const [invoiceOrder, setInvoiceOrder] = useState<InvoiceOrder | null>(null);

  const { data: orders = [] } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: items = [] } = useQuery({
    queryKey: ["order-items", id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase.from("order_items").select("*").eq("order_id", id);
      if (error) throw error;
      return data;
    },
  });

  const { data: events = [] } = useQuery({
    queryKey: ["order-events", id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase
        .from("order_events")
        .select("*")
        .eq("order_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const update = useMutation({
    mutationFn: async ({ oid, status }: { oid: string; status: string }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", oid);
      if (error) throw error;
      if (status === "confirmed") {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        const res = await fetch("/api/sms", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ orderId: oid }),
        });
        return res.json();
      }
      return null;
    },
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      toast.success("Status updated");
      if (r?.sent) toast.success("Confirmation SMS sent");
      else if (r && r.reason !== "Already sent") toast.warning(`SMS not sent: ${r.reason}`);
    },
    onError: () => toast.error("Could not update"),
  });

  const setPayment = useMutation({
    mutationFn: async ({ oid, payment_status }: { oid: string; payment_status: string }) => {
      const { error } = await supabase.from("orders").update({ payment_status }).eq("id", oid);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      toast.success("Payment updated");
    },
    onError: () => toast.error("Could not update"),
  });

  const list = orders.filter(
    (o) =>
      (filter === "all" || o.status === filter) &&
      (payFilter === "all" || o.payment_status === payFilter) &&
      (!q || `${o.order_number} ${o.customer_name} ${o.phone}`.toLowerCase().includes(q.toLowerCase()))
  );
  const selected = orders.find((o) => o.id === id);

  const openInvoiceFor = async (orderObj: typeof orders[number], e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    let orderItems = items;
    if (orderObj.id !== id) {
      const { data } = await supabase.from("order_items").select("*").eq("order_id", orderObj.id);
      orderItems = data || [];
    }
    setInvoiceOrder({
      ...orderObj,
      items: orderItems,
    });
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold uppercase">Orders</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time nationwide order registry, status tracking, and A4 color invoice printing.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Input
          placeholder="Search order #, customer, phone..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="max-w-xs bg-card"
        />
        {["all", ...ORDER_STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
              filter === s ? "bg-primary text-primary-foreground" : "bg-card"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {["all", "unpaid", "submitted", "verified"].map((s) => (
          <button
            key={s}
            onClick={() => setPayFilter(s)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              payFilter === s ? "bg-primary text-primary-foreground" : "bg-card"
            }`}
          >
            {s === "all" ? "All payments" : payLabel[s]}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b text-left text-muted-foreground">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Total</th>
              <th className="p-3">Delivery charge</th>
              <th className="p-3">Status</th>
              <th className="p-3">Date</th>
              <th className="p-3 text-right">Invoice</th>
            </tr>
          </thead>
          <tbody>
            {list.map((o) => (
              <tr
                key={o.id}
                className="cursor-pointer border-b hover:bg-muted transition"
                onClick={() => router.push(`/admin/orders?id=${o.id}`)}
              >
                <td className="p-3 font-bold text-primary">#{o.order_number}</td>
                <td className="p-3">
                  <span className="font-semibold">{o.customer_name}</span>
                  <div className="text-xs text-muted-foreground">{o.phone}</div>
                </td>
                <td className="p-3 font-bold">{taka(o.total)}</td>
                <td className="p-3">
                  <span className={`rounded px-2 py-0.5 text-xs ${payClass[o.payment_status]}`}>
                    {payLabel[o.payment_status]}
                  </span>
                  {o.payment_sender && (
                    <div className="mt-1 text-xs text-muted-foreground">bKash {o.payment_sender}</div>
                  )}
                </td>
                <td className="p-3">
                  <span className={`rounded px-2 py-0.5 text-xs capitalize ${statusClass[o.status]}`}>
                    {o.status}
                  </span>
                </td>
                <td className="p-3 text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</td>
                <td className="p-3 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs uppercase"
                    onClick={(e) => openInvoiceFor(o, e)}
                    title="Print A4 Color Invoice"
                  >
                    <Printer className="size-3.5 mr-1" /> Invoice
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="p-6 text-center text-muted-foreground">No orders found.</p>}
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && router.push("/admin/orders")}>
        <SheetContent className="overflow-y-auto w-full sm:max-w-md">
          {selected && (
            <>
              <SheetHeader className="border-b pb-4">
                <div className="flex items-center justify-between">
                  <SheetTitle className="font-display text-3xl">Order #{selected.order_number}</SheetTitle>
                  <Button
                    size="sm"
                    onClick={() => openInvoiceFor(selected)}
                    className="uppercase text-xs tracking-wider"
                  >
                    <Printer className="size-3.5 mr-1.5" /> Print A4 Invoice
                  </Button>
                </div>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6 pt-4 text-sm">
                <div className="flex flex-wrap gap-2">
                  {selected.status === "pending" && (
                    <button
                      className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground uppercase tracking-wider"
                      onClick={() => {
                        if (selected.payment_status !== "verified")
                          setPayment.mutate({ oid: selected.id, payment_status: "verified" });
                        update.mutate({ oid: selected.id, status: "confirmed" });
                      }}
                    >
                      Confirm payment &amp; order
                    </button>
                  )}
                  {selected.status === "confirmed" && (
                    <button
                      className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground uppercase tracking-wider"
                      onClick={() => update.mutate({ oid: selected.id, status: "shipped" })}
                    >
                      Dispatch To Courier
                    </button>
                  )}
                  {selected.status === "shipped" && (
                    <button
                      className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground uppercase tracking-wider"
                      onClick={() => update.mutate({ oid: selected.id, status: "delivered" })}
                    >
                      Mark delivered
                    </button>
                  )}
                </div>
                <div>
                  <p className="mb-1 font-semibold">Order Status</p>
                  <select
                    className="w-full rounded-md border bg-card p-2 capitalize"
                    value={selected.status}
                    onChange={(e) => update.mutate({ oid: selected.id, status: e.target.value })}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="rounded-md border p-3 bg-card">
                  <p className="mb-1 font-semibold">Delivery charge payment (bKash)</p>
                  <p>
                    <span className={`rounded px-2 py-0.5 text-xs ${payClass[selected.payment_status]}`}>
                      {payLabel[selected.payment_status]}
                    </span>{" "}
                    · {taka(selected.delivery_charge)}
                  </p>
                  {selected.payment_sender ? (
                    <p className="mt-1">
                      Sender: <strong>{selected.payment_sender}</strong>
                      {selected.payment_submitted_at &&
                        ` · ${new Date(selected.payment_submitted_at).toLocaleString()}`}
                    </p>
                  ) : (
                    <p className="mt-1 text-muted-foreground">Customer has not submitted a sender number.</p>
                  )}
                  <div className="mt-2 flex gap-2">
                    {selected.payment_status !== "verified" && (
                      <button
                        className="rounded bg-primary px-3 py-1 text-xs text-primary-foreground"
                        onClick={() =>
                          setPayment.mutate({ oid: selected.id, payment_status: "verified" })
                        }
                      >
                        Mark as paid
                      </button>
                    )}
                    {selected.payment_status !== "unpaid" && (
                      <button
                        className="rounded border px-3 py-1 text-xs"
                        onClick={() =>
                          setPayment.mutate({ oid: selected.id, payment_status: "unpaid" })
                        }
                      >
                        Mark not paid
                      </button>
                    )}
                  </div>
                  {selected.confirmation_sms_sent_at && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Confirmation SMS sent {new Date(selected.confirmation_sms_sent_at).toLocaleString()}
                    </p>
                  )}
                </div>
                <div className="rounded-md border p-3 bg-card">
                  <p className="mb-2 font-semibold">History &amp; Audit Trail</p>
                  {events.length === 0 ? (
                    <p className="text-muted-foreground text-xs">No activity recorded yet.</p>
                  ) : (
                    <ol className="space-y-2">
                      {events.map((e) => (
                        <li key={e.id} className="flex items-start gap-2 text-xs">
                          <span className="mt-1 size-2 shrink-0 rounded-full bg-primary" />
                          <span>
                            <span className="font-semibold">{eventLabel(e.action)}</span>
                            <span className="text-muted-foreground">
                              {" "}
                              · {new Date(e.created_at).toLocaleString()}
                            </span>
                            <span className="block text-muted-foreground">
                              by {e.actor_email ?? "customer"}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
                <div className="rounded-md bg-muted p-3">
                  <p className="font-semibold">{selected.customer_name}</p>
                  {selected.customer_email && (
                    <p>
                      <a href={`mailto:${selected.customer_email}`} className="underline break-all text-xs">
                        {selected.customer_email}
                      </a>
                    </p>
                  )}
                  <p>
                    <a href={`tel:${selected.phone}`} className="underline font-semibold text-primary">
                      {selected.phone}
                    </a>
                  </p>
                  <p className="text-xs text-foreground/80 mt-1">{selected.address}</p>
                  <p className="text-xs text-muted-foreground font-medium">
                    {selected.area} · {selected.inside_dhaka ? "Inside Dhaka (BDT 70)" : "Outside Dhaka (BDT 130)"}
                  </p>
                  {selected.note && <p className="mt-2 text-xs italic bg-card p-2 rounded border">Note: {selected.note}</p>}
                </div>
                <ul className="divide-y border-y">
                  {items.map((i) => (
                    <li key={i.id} className="flex justify-between py-2 text-xs">
                      <span>
                        <strong className="text-foreground">{i.product_name}</strong>
                        <br />
                        <span className="text-muted-foreground">
                          Size {i.size}
                          {i.color && ` · ${i.color}`} × {i.quantity}
                        </span>
                      </span>
                      <span className="font-semibold">{taka(Number(i.unit_price) * i.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="space-y-1 pt-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{taka(selected.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Delivery</span>
                    <span>{taka(selected.delivery_charge)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-primary border-t pt-2">
                    <span>Total</span>
                    <span>{taka(selected.total)}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* A4 Printable Color Invoice Modal */}
      <OrderInvoiceModal
        open={!!invoiceOrder}
        onOpenChange={(op) => !op && setInvoiceOrder(null)}
        order={invoiceOrder}
      />
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div>Loading orders…</div>}>
      <OrdersContent />
    </Suspense>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Printer, Truck, CheckCircle2, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { taka } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { OrderInvoiceModal, type InvoiceOrder } from "@/components/admin/OrderInvoiceModal";

export default function AdminDispatchPage() {
  const qc = useQueryClient();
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
    queryKey: ["dispatch-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_items")
        .select("id, order_id, product_name, size, color, quantity, unit_price");
      if (error) throw error;
      return data;
    },
  });

  const set = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      toast.success(v.status === "shipped" ? "Order dispatched to courier" : "Marked delivered");
    },
    onError: () => toast.error("Could not update"),
  });

  const queue = orders.filter((o) => o.status === "confirmed").reverse();
  const onTheWay = orders.filter((o) => o.status === "shipped");

  const openInvoice = (o: typeof orders[number]) => {
    const orderItems = items
      .filter((i) => i.order_id === o.id)
      .map((i) => ({
        ...i,
        size: i.size || "M",
      }));
    setInvoiceOrder({
      ...o,
      items: orderItems,
    });
  };

  const card = (o: (typeof orders)[number], action: "shipped" | "delivered") => (
    <div key={o.id} className="rounded-xl border bg-card p-5 shadow-xs hover:shadow-md transition">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link href={`/admin/orders?id=${o.id}`} className="font-bold text-lg text-primary underline">
              #{o.order_number}
            </Link>
            <span className="text-muted-foreground">·</span>
            <span className="font-bold text-foreground">{o.customer_name}</span>
          </div>

          <p className="text-xs font-semibold text-primary mt-1">
            <a href={`tel:${o.phone}`} className="underline">
              {o.phone}
            </a>
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {o.address}, {o.area} · <strong className="text-foreground">{o.inside_dhaka ? "Inside Dhaka (BDT 70)" : "Outside Dhaka (BDT 130)"}</strong>
          </p>

          <ul className="mt-3 text-xs space-y-1 bg-muted/30 p-2.5 rounded-md border">
            {items
              .filter((i) => i.order_id === o.id)
              .map((i, k) => (
                <li key={k} className="flex justify-between">
                  <span>
                    <strong>{i.product_name}</strong> · Size {i.size}
                    {i.color && ` · ${i.color}`} × {i.quantity}
                  </span>
                </li>
              ))}
          </ul>

          <p className="mt-3 text-xs">
            Collect on delivery (COD):{" "}
            <strong className="text-sm font-bold text-primary">
              {taka(
                Number(o.total) -
                  (o.payment_status === "verified" ? Number(o.delivery_charge) : 0)
              )}
            </strong>
            {o.payment_status === "verified" && (
              <span className="ml-2 text-[11px] text-emerald-600 font-medium">
                (bKash Delivery Fee Paid)
              </span>
            )}
          </p>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            className="text-xs uppercase tracking-wider"
            onClick={() => openInvoice(o)}
          >
            <Printer className="size-3.5 mr-1" /> Print Slip
          </Button>

          <Button
            size="sm"
            disabled={set.isPending}
            onClick={() => set.mutate({ id: o.id, status: action })}
            className="text-xs uppercase tracking-wider"
          >
            <Truck className="size-3.5 mr-1" />
            {action === "shipped" ? "Dispatch" : "Mark Delivered"}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold uppercase">Dispatch Queue</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Order packaging, printable dispatch slips, courier handover, and delivery sign-offs.
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold uppercase">
            Ready to Dispatch ({queue.length})
          </h2>
          <span className="text-xs text-muted-foreground">
            Confirmed orders awaiting courier rider pickup
          </span>
        </div>

        <div className="space-y-3">
          {queue.map((o) => card(o, "shipped"))}
          {queue.length === 0 && (
            <p className="rounded-lg border bg-card p-8 text-center text-muted-foreground text-sm">
              No confirmed orders waiting in dispatch queue.
            </p>
          )}
        </div>
      </div>

      <div className="space-y-4 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold uppercase">
            On The Way ({onTheWay.length})
          </h2>
          <span className="text-xs text-muted-foreground">
            In-transit with Steadfast / Pathao / RedX
          </span>
        </div>

        <div className="space-y-3">
          {onTheWay.map((o) => card(o, "delivered"))}
          {onTheWay.length === 0 && (
            <p className="rounded-lg border bg-card p-8 text-center text-muted-foreground text-sm">
              No parcels currently on the way.
            </p>
          )}
        </div>
      </div>

      {/* A4 Invoice Modal */}
      <OrderInvoiceModal
        open={!!invoiceOrder}
        onOpenChange={(op) => !op && setInvoiceOrder(null)}
        order={invoiceOrder}
      />
    </div>
  );
}

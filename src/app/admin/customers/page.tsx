"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Users, 
  Search, 
  Phone, 
  Mail, 
  MapPin, 
  ShoppingBag, 
  ArrowUpRight,
  ChevronRight
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { taka } from "@/lib/store";

interface CustomerAgg {
  phone: string;
  name: string;
  email?: string | null;
  address: string;
  area: string;
  inside_dhaka: boolean;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string;
  orders: any[];
}

export default function AdminCustomersPage() {
  const [q, setQ] = useState("");
  const [locFilter, setLocFilter] = useState<"all" | "dhaka" | "outside">("all");
  const [selectedCust, setSelectedCust] = useState<CustomerAgg | null>(null);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["admin-customer-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const customers = useMemo(() => {
    const map = new Map<string, CustomerAgg>();

    orders.forEach((o) => {
      const key = o.phone ? o.phone.trim() : o.customer_name;
      const existing = map.get(key);

      if (!existing) {
        map.set(key, {
          phone: o.phone,
          name: o.customer_name,
          email: o.customer_email,
          address: o.address,
          area: o.area,
          inside_dhaka: o.inside_dhaka,
          orderCount: 1,
          totalSpent: o.status !== "cancelled" ? Number(o.total) : 0,
          lastOrderDate: o.created_at,
          orders: [o],
        });
      } else {
        existing.orderCount += 1;
        if (o.status !== "cancelled") {
          existing.totalSpent += Number(o.total);
        }
        existing.orders.push(o);
        // Keep latest address
        if (new Date(o.created_at) > new Date(existing.lastOrderDate)) {
          existing.lastOrderDate = o.created_at;
          existing.address = o.address;
          existing.area = o.area;
        }
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders]);

  const filtered = customers.filter((c) => {
    const matchesQ =
      !q ||
      c.name.toLowerCase().includes(q.toLowerCase()) ||
      c.phone.toLowerCase().includes(q.toLowerCase()) ||
      c.area.toLowerCase().includes(q.toLowerCase());

    const matchesLoc =
      locFilter === "all" ||
      (locFilter === "dhaka" ? c.inside_dhaka : !c.inside_dhaka);

    return matchesQ && matchesLoc;
  });

  const totalSpentAll = customers.reduce((s, c) => s + c.totalSpent, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold uppercase">Customer Directory</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Verified shoppers, lifetime value (LTV), repeat purchase frequency, and delivery addresses.
          </p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-3 sm:p-5 shadow-xs min-w-0">
          <p className="text-xs text-muted-foreground">Unique Customers</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
            {customers.length}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-3 sm:p-5 shadow-xs min-w-0">
          <p className="text-xs text-muted-foreground">Total Customer LTV</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-primary truncate">
            {taka(totalSpentAll)}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-3 sm:p-5 shadow-xs min-w-0">
          <p className="text-xs text-muted-foreground">Dhaka Metro Customers</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
            {customers.filter((c) => c.inside_dhaka).length}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-3 sm:p-5 shadow-xs min-w-0">
          <p className="text-xs text-muted-foreground">Repeat Buyers</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
            {customers.filter((c) => c.orderCount > 1).length}
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-y py-3">
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search by customer name, phone, or area..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-64 md:w-80 bg-card text-xs"
          />
        </div>
        <div className="flex items-center gap-2">
          {[
            { id: "all", label: "All Customers" },
            { id: "dhaka", label: "Inside Dhaka" },
            { id: "outside", label: "Outside Dhaka" },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setLocFilter(btn.id as any)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                locFilter === btn.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card hover:bg-muted"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customers Table */}
      <div className="overflow-x-auto rounded-lg border bg-card shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b bg-muted/40 font-semibold uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Customer</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Location</th>
              <th className="p-3 text-center">Orders</th>
              <th className="p-3">Total Spend</th>
              <th className="p-3">Last Active</th>
              <th className="p-3 text-right">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((c, idx) => (
              <tr
                key={idx}
                className="hover:bg-muted/30 cursor-pointer transition"
                onClick={() => setSelectedCust(c)}
              >
                <td className="p-3">
                  <p className="font-bold text-foreground text-sm">{c.name}</p>
                  {c.email && <p className="text-[11px] text-muted-foreground">{c.email}</p>}
                </td>
                <td className="p-3 font-mono font-medium text-primary">
                  {c.phone}
                </td>
                <td className="p-3 text-muted-foreground">
                  <span className="font-medium text-foreground">{c.area}</span>
                  <span className="block text-[10px]">
                    {c.inside_dhaka ? "Dhaka Metro" : "District Outside"}
                  </span>
                </td>
                <td className="p-3 text-center font-bold text-sm">
                  <span className="rounded-full bg-accent px-2 py-0.5 text-primary">
                    {c.orderCount}
                  </span>
                </td>
                <td className="p-3 font-bold text-foreground text-sm">
                  {taka(c.totalSpent)}
                </td>
                <td className="p-3 text-muted-foreground">
                  {new Date(c.lastOrderDate).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>
                <td className="p-3 text-right">
                  <Button size="sm" variant="ghost" className="h-7 text-xs">
                    View <ChevronRight className="size-3.5 ml-1" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            No customers found matching &quot;{q}&quot;.
          </div>
        )}
      </div>

      {/* Customer Orders Sheet */}
      <Sheet open={!!selectedCust} onOpenChange={(o) => !o && setSelectedCust(null)}>
        <SheetContent className="overflow-y-auto sm:max-w-md">
          {selectedCust && (
            <>
              <SheetHeader className="border-b pb-4">
                <SheetTitle className="font-display text-3xl uppercase">
                  {selectedCust.name}
                </SheetTitle>
                <p className="text-xs text-muted-foreground font-mono">{selectedCust.phone}</p>
              </SheetHeader>

              <div className="space-y-4 pt-4 text-xs">
                <div className="rounded-lg border bg-muted/20 p-4 space-y-1">
                  <p className="font-bold uppercase text-primary tracking-wider text-[11px]">Delivery Address</p>
                  <p className="text-sm font-semibold text-foreground">{selectedCust.address}</p>
                  <p className="text-muted-foreground">{selectedCust.area} · {selectedCust.inside_dhaka ? "Inside Dhaka" : "Outside Dhaka"}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border p-3 bg-card">
                    <p className="text-muted-foreground">Total Orders</p>
                    <p className="text-xl font-bold font-display text-primary">{selectedCust.orderCount}</p>
                  </div>
                  <div className="rounded-lg border p-3 bg-card">
                    <p className="text-muted-foreground">Lifetime Spent</p>
                    <p className="text-xl font-bold font-display text-primary">{taka(selectedCust.totalSpent)}</p>
                  </div>
                </div>

                <div>
                  <p className="font-bold uppercase tracking-wider text-muted-foreground mb-2">Order History</p>
                  <div className="space-y-2">
                    {selectedCust.orders.map((o) => (
                      <div key={o.id} className="rounded-lg border bg-card p-3 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-foreground">#{o.order_number}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-primary">{taka(o.total)}</p>
                          <span className="rounded bg-muted px-2 py-0.5 text-[10px] uppercase font-semibold">
                            {o.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

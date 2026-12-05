"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  CalendarIcon, 
  ShoppingCart, 
  Truck, 
  Package, 
  Image as ImageIcon, 
  AlertTriangle, 
  Printer, 
  ArrowUpRight,
  TrendingUp,
  ShieldCheck
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ORDER_STATUSES, statusClass } from "@/lib/admin";
import { taka } from "@/lib/store";
import { dhakaDayRange, dhakaToday } from "@/lib/style-filter";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { OrderInvoiceModal, type InvoiceOrder } from "@/components/admin/OrderInvoiceModal";
import { DashboardCharts } from "@/components/admin/DashboardCharts";

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const today = dhakaToday();
  const dateParam = searchParams.get("date");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateParam ?? "") ? dateParam! : today;

  const [invoiceOrder, setInvoiceOrder] = useState<InvoiceOrder | null>(null);

  const setDate = (d: string) => {
    if (d === today) {
      router.push("/admin");
    } else {
      router.push(`/admin?date=${d}`);
    }
  };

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

  const { data: products = [] } = useQuery({
    queryKey: ["admin-dashboard-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id, name, stock, low_stock_threshold");
      if (error) throw error;
      return data;
    },
  });

  const lowStockProducts = products.filter((p) => p.stock <= p.low_stock_threshold);

  const { start, end } = dhakaDayRange(date);
  const dayOrders = orders.filter((o) => {
    const t = new Date(o.created_at).toISOString();
    return t >= start && t < end;
  });
  const daySales = dayOrders
    .filter((o) => o.status !== "cancelled")
    .reduce((s, o) => s + Number(o.total), 0);
  const pending = orders.filter((o) => o.status === "pending");
  const confirmed = orders.filter((o) => o.status === "confirmed");
  const sales = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total), 0);
  const label = date === today ? "Today" : format(new Date(`${date}T00:00:00`), "d MMM yyyy");

  const stats = [
    [`${label}'s orders`, dayOrders.length],
    [`${label}'s sales`, taka(daySales)],
    ["Pending orders", pending.length],
    ["Total sales", taka(sales)],
  ];

  const printInvoice = async (o: typeof orders[number], e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const { data: items } = await supabase.from("order_items").select("*").eq("order_id", o.id);
    setInvoiceOrder({
      ...o,
      items: items || [],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl font-bold uppercase">Executive Dashboard</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Operational overview, sales volume, and quick logistics actions.
          </p>
        </div>

        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="justify-start font-normal text-xs h-9">
                <CalendarIcon className="mr-2 size-3.5" /> {format(new Date(`${date}T00:00:00`), "PPP")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={new Date(`${date}T00:00:00`)}
                onSelect={(d) => d && setDate(format(d, "yyyy-MM-dd"))}
                disabled={{ after: new Date(`${today}T00:00:00`) }}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
          {date !== today && (
            <Button variant="secondary" size="sm" onClick={() => setDate(today)} className="text-xs">
              Today
            </Button>
          )}
        </div>
      </div>

      {/* Quick Launchpad Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/admin/orders"
          className="rounded-lg border bg-card p-3 shadow-xs hover:border-primary/50 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-md bg-accent text-primary flex items-center justify-center">
              <ShoppingCart className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold">Process Orders</p>
              <p className="text-[10px] text-muted-foreground">{pending.length} pending</p>
            </div>
          </div>
          <ArrowUpRight className="size-4 text-muted-foreground hidden sm:block" />
        </Link>

        <Link
          href="/admin/dispatch"
          className="rounded-lg border bg-card p-3 shadow-xs hover:border-primary/50 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-md bg-accent text-primary flex items-center justify-center">
              <Truck className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold">Courier Dispatch</p>
              <p className="text-[10px] text-muted-foreground">{confirmed.length} ready</p>
            </div>
          </div>
          <ArrowUpRight className="size-4 text-muted-foreground hidden sm:block" />
        </Link>

        <Link
          href="/admin/products"
          className="rounded-lg border bg-card p-3 shadow-xs hover:border-primary/50 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-md bg-accent text-primary flex items-center justify-center">
              <Package className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold">Catalog &amp; Stock</p>
              <p className="text-[10px] text-muted-foreground">{products.length} products</p>
            </div>
          </div>
          <ArrowUpRight className="size-4 text-muted-foreground hidden sm:block" />
        </Link>

        <Link
          href="/admin/media"
          className="rounded-lg border bg-card p-3 shadow-xs hover:border-primary/50 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-md bg-accent text-primary flex items-center justify-center">
              <ImageIcon className="size-4" />
            </div>
            <div>
              <p className="text-xs font-bold">Media Studio</p>
              <p className="text-[10px] text-muted-foreground">Upload &amp; edit</p>
            </div>
          </div>
          <ArrowUpRight className="size-4 text-muted-foreground hidden sm:block" />
        </Link>
      </div>

      {/* Restock Alert Bar */}
      {lowStockProducts.length > 0 && (
        <div className="flex items-center justify-between rounded-lg border border-sale/30 bg-sale/10 p-3.5 text-xs text-foreground">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-sale shrink-0" />
            <span>
              <strong>Inventory Warning:</strong> {lowStockProducts.length} product(s) are low in stock (
              {lowStockProducts.map((p) => `${p.name}: ${p.stock} units`).join(", ")}).
            </span>
          </div>
          <Link href="/admin/products" className="font-bold underline text-sale shrink-0">
            Manage Stock
          </Link>
        </div>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([l, v]) => (
          <div key={l} className="rounded-xl border bg-card p-3 sm:p-5 shadow-xs min-w-0">
            <p className="text-xs text-muted-foreground truncate">{l}</p>
            <p className="mt-1 font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground truncate">{v}</p>
          </div>
        ))}
      </div>

      {/* Visual Charts & Graphical Intelligence */}
      <DashboardCharts orders={orders} />

      <div className="flex flex-wrap gap-2">
        {ORDER_STATUSES.map((s) => (
          <span key={s} className={`rounded px-2.5 py-1 text-xs capitalize ${statusClass[s]}`}>
            {s}: <strong>{dayOrders.filter((o) => o.status === s).length}</strong>
          </span>
        ))}
      </div>

      {/* Orders List */}
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold uppercase">Orders · {label}</h2>
          <Link href="/admin/orders" className="text-xs font-semibold underline">
            View All Orders
          </Link>
        </div>

        <div className="mt-3 divide-y rounded-xl border bg-card shadow-xs overflow-hidden">
          {dayOrders.map((o) => (
            <Link
              key={o.id}
              href={`/admin/orders?id=${o.id}`}
              className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 p-3 sm:p-4 text-sm hover:bg-muted/30 transition"
            >
              <div className="min-w-0">
                <strong className="text-primary font-bold">#{o.order_number}</strong> · {o.customer_name}
                <div className="text-xs text-muted-foreground">
                  {o.phone} · {new Date(o.created_at).toLocaleTimeString("en-BD", { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold">{taka(o.total)}</span>
                <span className={`rounded px-2 py-0.5 text-xs capitalize ${statusClass[o.status]}`}>
                  {o.status}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs uppercase"
                  onClick={(e) => printInvoice(o, e)}
                  title="Print A4 Color Invoice"
                >
                  <Printer className="size-3 mr-1" /> Invoice
                </Button>
              </div>
            </Link>
          ))}
          {dayOrders.length === 0 && (
            <p className="p-8 text-center text-muted-foreground text-sm">
              No orders placed on this day.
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

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading dashboard…</div>}>
      <DashboardContent />
    </Suspense>
  );
}

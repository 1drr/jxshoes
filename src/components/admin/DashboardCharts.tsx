"use client";

import { useMemo } from "react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";
import { format, subDays, parseISO } from "date-fns";
import { TrendingUp, ShoppingBag, PieChart as PieIcon, BarChart3 } from "lucide-react";
import { taka } from "@/lib/store";

interface Order {
  id: string;
  created_at: string;
  total: number;
  delivery_charge: number;
  status: string;
  inside_dhaka: boolean;
}

interface DashboardChartsProps {
  orders: Order[];
}

const COLORS = [
  "#0F766E", // Primary Teal
  "#0D9488", // Teal 600
  "#F59E0B", // Amber (Pending)
  "#3B82F6", // Blue (Shipped)
  "#10B981", // Emerald (Delivered)
  "#EF4444", // Rose (Cancelled)
];

export function DashboardCharts({ orders }: DashboardChartsProps) {
  // 1. Last 7 Days Daily Revenue & Orders Trend
  const dailyData = useMemo(() => {
    const daysMap: Record<string, { date: string; displayDate: string; revenue: number; orders: number }> = {};
    
    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = subDays(new Date(), i);
      const key = format(d, "yyyy-MM-dd");
      daysMap[key] = {
        date: key,
        displayDate: format(d, "EEE (d MMM)"),
        revenue: 0,
        orders: 0,
      };
    }

    orders.forEach((o) => {
      try {
        const orderDate = format(parseISO(o.created_at), "yyyy-MM-dd");
        if (daysMap[orderDate]) {
          daysMap[orderDate].orders += 1;
          if (o.status !== "cancelled") {
            daysMap[orderDate].revenue += Number(o.total || 0);
          }
        }
      } catch {
        // ignore parse errors
      }
    });

    return Object.values(daysMap);
  }, [orders]);

  // 2. Order Fulfillment Status Split
  const statusData = useMemo(() => {
    const statusCounts: Record<string, number> = {
      pending: 0,
      confirmed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };

    orders.forEach((o) => {
      const st = o.status?.toLowerCase() || "pending";
      if (statusCounts[st] !== undefined) {
        statusCounts[st] += 1;
      } else {
        statusCounts[st] = 1;
      }
    });

    return Object.entries(statusCounts).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));
  }, [orders]);

  // 3. Zone Distribution: Inside Dhaka vs Outside Dhaka
  const zoneData = useMemo(() => {
    let inside = 0;
    let outside = 0;
    orders.forEach((o) => {
      if (o.inside_dhaka) inside++;
      else outside++;
    });

    return [
      { name: "Inside Dhaka (Metro)", count: inside, fill: "#0F766E" },
      { name: "Outside Dhaka (Districts)", count: outside, fill: "#F59E0B" },
    ];
  }, [orders]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* 7-Day Revenue & Volume Area Trend */}
      <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              <h2 className="font-display text-xl uppercase tracking-wider text-foreground">
                Revenue &amp; Sales Velocity (Last 7 Days)
              </h2>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Daily revenue intake and order volumes across all digital channels.
            </p>
          </div>
          <span className="self-start sm:self-auto rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary uppercase">
            Live Pulse
          </span>
        </div>

        <div className="h-[260px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F766E" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#0F766E" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.6} />
              <XAxis 
                dataKey="displayDate" 
                tick={{ fontSize: 11 }} 
                stroke="#64748B" 
                tickLine={false} 
              />
              <YAxis 
                tick={{ fontSize: 11 }} 
                stroke="#64748B" 
                tickLine={false} 
                tickFormatter={(val) => `BDT ${val}`}
              />
              <Tooltip 
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const rev = payload[0].value;
                    const ord = payload[0].payload.orders;
                    return (
                      <div className="rounded-lg border border-border bg-card p-2.5 shadow-md text-xs">
                        <p className="font-bold text-foreground mb-1">{label}</p>
                        <p className="text-primary font-semibold">Revenue: {taka(Number(rev))}</p>
                        <p className="text-muted-foreground">Orders: {ord} bookings</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area 
                type="monotone" 
                dataKey="revenue" 
                stroke="#0F766E" 
                strokeWidth={2.5} 
                fillOpacity={1} 
                fill="url(#revenueGradient)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Order Status Breakdown Chart */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <PieIcon className="size-4 text-primary" />
            <h2 className="font-display text-xl uppercase tracking-wider text-foreground">
              Pipeline Distribution
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mb-2">
            Order lifecycle and fulfillment stages.
          </p>

          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {statusData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [
                    `${val ?? 0} orders`,
                    name ?? "",
                  ]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: "8px",
                    fontSize: "11px",
                    border: "1px solid #E2E8F0",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Legend pills */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
          {statusData.map((st, i) => (
            <div key={st.name} className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
              <span 
                className="size-2 rounded-full" 
                style={{ backgroundColor: COLORS[i % COLORS.length] }} 
              />
              <span className="text-muted-foreground">{st.name}:</span>
              <strong>{st.value}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

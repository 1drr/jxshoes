"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { 
  FolderTree, 
  LayoutDashboard, 
  LogOut, 
  Package, 
  Settings,
  ShoppingCart,
  Store,
  Truck,
  Image as ImageIcon,
  Users,
  BarChart3,
  CreditCard,
  Code2,
  Lock,
  Menu,
  X,
  ShieldCheck,
  Star,
  Ticket
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

interface NavGroup {
  title: string;
  items: {
    href: string;
    label: string;
    icon: any;
    exact?: boolean;
    locked?: boolean;
    /** Which roles see this entry. Omitted = admin-only. */
    roles?: Array<"admin" | "moderator">;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Operations",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/orders", label: "Orders & Invoices", icon: ShoppingCart, roles: ["admin", "moderator"] },
      { href: "/admin/dispatch", label: "Dispatch Queue", icon: Truck, roles: ["admin", "moderator"] },
    ],
  },
  {
    title: "Catalog & Creative",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: FolderTree },
      { href: "/admin/coupons", label: "Coupons", icon: Ticket },
      { href: "/admin/reviews", label: "Reviews", icon: Star },
      { href: "/admin/media", label: "Media Gallery", icon: ImageIcon },
    ],
  },
  {
    title: "Customers & Insights",
    items: [
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/analytics", label: "Analytics & Reports", icon: BarChart3 },
    ],
  },
  {
    title: "Enterprise Integrations",
    items: [
      { href: "/admin/courier", label: "Courier Integrations", icon: Truck, locked: true },
      { href: "/admin/payments", label: "Payment Gateways", icon: CreditCard, locked: true },
      { href: "/admin/api", label: "Developer & APIs", icon: Code2, locked: true },
      { href: "/admin/settings", label: "Store Settings", icon: Settings },
    ],
  },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();

  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<"admin" | "moderator" | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      const { data } = await supabase.auth.getUser();
      // Local demo preview: in dev, no signed-in user renders the panel with a placeholder identity.
      if (!data.user && process.env.NODE_ENV === "development") {
        setUserEmail("demo@jxshoes.dev");
        setRole("admin");
        setLoading(false);
        return;
      }
      if (!data.user) {
        router.push("/auth");
        return;
      }
      setUserEmail(data.user.email ?? "");
      const { data: adminCheck } = await supabase.rpc("has_role", {
        _user_id: data.user.id,
        _role: "admin",
      });
      if (adminCheck) {
        setRole("admin");
      } else {
        const { data: modCheck } = await supabase.rpc("has_role", {
          _user_id: data.user.id,
          _role: "moderator",
        });
        setRole(modCheck ? "moderator" : null);
      }
      setLoading(false);
    }
    checkAuth();
  }, [router]);

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    router.push("/auth");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted text-sm font-medium">
        Verifying administrative authorization…
      </div>
    );
  }

  if (!role) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center bg-muted">
        <h1 className="text-3xl font-bold uppercase">Restricted Access</h1>
        <p className="text-muted-foreground">{userEmail} is not an authorized administrator.</p>
        <Button onClick={signOut}>Sign Out</Button>
      </div>
    );
  }

  const renderNavLinks = () => (
    <div className="space-y-6">
      {NAV_GROUPS.map((group, gIdx) => {
        const items = role === "moderator" ? group.items.filter((it) => it.roles?.includes("moderator")) : group.items;
        if (!items.length) return null;
        return (
        <div key={gIdx} className="space-y-1.5">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-sidebar-foreground/60">
            {group.title}
          </p>
          <div className="space-y-0.5">
            {items.map((item) => {
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-md px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-xs"
                      : "text-sidebar-foreground/90 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <item.icon className="size-4 shrink-0" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </div>
                  {item.locked && (
                    <Lock className="size-3 text-sidebar-foreground/50" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-muted md:flex-row">
      {/* MOBILE TOP BAR (hidden on desktop) */}
      <div className="flex items-center justify-between border-b bg-sidebar px-4 py-3 text-sidebar-foreground md:hidden print:hidden">
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="p-1 text-sidebar-foreground hover:opacity-80"
          aria-label="Open navigation menu"
        >
          <Menu className="size-6" strokeWidth={1.5} />
        </button>

        <div className="flex items-center gap-2">
          <img
            src="/brand/logo-wide.png"
            alt={DEFAULT_BRAND_NAME}
            className="h-8 w-auto object-contain"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = "none";
            }}
          />
          <span className="font-display text-2xl font-bold tracking-[0.15em]">
            {DEFAULT_BRAND_NAME}
          </span>
        </div>

        <button onClick={signOut} className="p-1 hover:opacity-80" aria-label="Sign out">
          <LogOut className="size-5" />
        </button>
      </div>

      {/* MOBILE NAVIGATION DRAWER */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar text-sidebar-foreground p-0 border-sidebar-border overflow-y-auto">
          <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="/brand/logo-wide.png" alt={DEFAULT_BRAND_NAME} className="h-8 w-auto object-contain" />
              <span className="font-display text-2xl font-bold tracking-wider">{DEFAULT_BRAND_NAME}</span>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
              <X className="size-5 text-sidebar-foreground" />
            </button>
          </div>
          <div className="p-4">{renderNavLinks()}</div>
          <div className="p-4 border-t border-sidebar-border space-y-2">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold hover:bg-sidebar-accent"
            >
              <Store className="size-4" /> View Storefront
            </Link>
            <button
              onClick={signOut}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-destructive-foreground hover:bg-sidebar-accent"
            >
              <LogOut className="size-4" /> Sign Out
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden bg-sidebar text-sidebar-foreground md:flex md:w-64 md:flex-col md:sticky md:top-0 md:h-screen print:hidden border-r border-sidebar-border">
        {/* Brand Header */}
        <div className="p-5 border-b border-sidebar-border flex items-center gap-3">
          <img
            src="/brand/logo-wide.png"
            alt={DEFAULT_BRAND_NAME}
            className="h-9 w-auto object-contain"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = "none";
            }}
          />
          <div>
            <span className="font-display text-2xl font-bold tracking-[0.15em] block leading-none">
              {DEFAULT_BRAND_NAME}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/70">
              Enterprise Admin
            </span>
          </div>
        </div>

        {/* Scrollable Navigation */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {renderNavLinks()}
        </div>

        {/* Sidebar Footer User & View Store */}
        <div className="p-4 border-t border-sidebar-border space-y-1.5 bg-sidebar-accent/30">
          <div className="px-3 py-1 text-[11px] text-sidebar-foreground/70 truncate">
            Admin: <strong>{userEmail}</strong>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold hover:bg-sidebar-accent transition"
          >
            <Store className="size-4" /> View Storefront
          </Link>
          <button
            onClick={signOut}
            className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold hover:bg-sidebar-accent transition text-destructive-foreground"
          >
            <LogOut className="size-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT WORKSPACE */}
      <main className="flex-1 p-4 md:p-8 min-w-0 max-w-full overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}

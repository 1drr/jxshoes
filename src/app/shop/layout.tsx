import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop All — Everyday Cotton Essentials",
  description: "Premium combed cotton t-shirts, polos and henleys with nationwide cash-on-delivery.",
  alternates: { canonical: "/shop" },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

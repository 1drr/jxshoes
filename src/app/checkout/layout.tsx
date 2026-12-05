import type { Metadata } from "next";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export const metadata: Metadata = {
  title: "Checkout",
  description: `Complete your ${DEFAULT_BRAND_NAME} order — cash on delivery across Bangladesh.`,
  alternates: { canonical: "/checkout" },
  robots: { index: false, follow: false },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

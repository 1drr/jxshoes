import type { Metadata } from "next";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export const metadata: Metadata = {
  title: "Your Cart",
  description: `Review your selected ${DEFAULT_BRAND_NAME} items.`,
  alternates: { canonical: "/cart" },
  robots: { index: false, follow: false },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

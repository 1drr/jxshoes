import type { Metadata } from "next";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export const metadata: Metadata = {
  title: "Track Your Order",
  description: `Track your ${DEFAULT_BRAND_NAME} order status with your order number and phone.`,
  alternates: { canonical: "/track-order" },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

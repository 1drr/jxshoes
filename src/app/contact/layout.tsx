import type { Metadata } from "next";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export const metadata: Metadata = {
  title: "Contact & Customer Care",
  description: `Reach ${DEFAULT_BRAND_NAME} support by phone, WhatsApp, email or visit our Dhaka studio.`,
  alternates: { canonical: "/contact" },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

import type { Metadata } from "next";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";

export const metadata: Metadata = {
  title: "Sign In",
  description: `Sign in to the ${DEFAULT_BRAND_NAME} admin panel.`,
  alternates: { canonical: "/auth" },
  robots: { index: false, follow: false },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact & Customer Care",
  description: "Reach MEGHRO support by phone, WhatsApp, email or visit our Dhaka studio.",
  alternates: { canonical: "/contact" },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

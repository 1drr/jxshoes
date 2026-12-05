import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Style Finder",
  description: "Answer four quick steps and get personalized outfit picks from our in-stock collection.",
  alternates: { canonical: "/style-finder" },
};

export default function RouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

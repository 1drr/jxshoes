"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center text-foreground font-sans">
        <h2 className="text-4xl font-extrabold uppercase tracking-wider">
          Something went wrong
        </h2>
        <p className="mt-3 max-w-md text-sm text-muted-foreground">
          We encountered an unexpected error. Please try reloading the page.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => reset()} variant="default" className="uppercase tracking-wider">
            Try again
          </Button>
          <Button asChild variant="outline" className="uppercase tracking-wider">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </body>
    </html>
  );
}

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <h2 className="font-display text-4xl font-bold uppercase tracking-wider text-primary">
        Something went wrong
      </h2>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        We encountered an unexpected issue. Please try refreshing or return to the home page.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={() => reset()} variant="default" className="uppercase tracking-wider">
          Try again
        </Button>
        <Button asChild variant="outline" className="uppercase tracking-wider">
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}

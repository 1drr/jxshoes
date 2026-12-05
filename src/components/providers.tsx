"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { CartProvider } from "@/lib/cart";
import { Toaster } from "@/components/ui/sonner";
import { onAuthStateChange } from "@/lib/auth";
import { getRepositories } from "@/server/repositories";
import { initMetaPixel, pageView } from "@/lib/meta-pixel";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
          },
        },
      })
  );

  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChange((session) => {
      if (session !== null) queryClient.invalidateQueries();
    });
    return unsubscribe;
  }, [queryClient]);

  useEffect(() => {
    void getRepositories()
      .then((repo) => repo.settings.publicStoreSettings())
      .then((data) => {
        if (data?.meta_pixel_id) void initMetaPixel(data.meta_pixel_id);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    pageView();
  }, [pathname]);

  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        {children}
        <Toaster position="top-center" />
      </CartProvider>
    </QueryClientProvider>
  );
}

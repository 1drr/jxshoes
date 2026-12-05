"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { CartProvider } from "@/lib/cart";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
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
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  useEffect(() => {
    supabase.rpc("public_store_settings").then(({ data: rows }) => {
      const data = rows?.[0];
      if (data?.meta_pixel_id) void initMetaPixel(data.meta_pixel_id);
    });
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

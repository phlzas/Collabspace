"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } }));

  useEffect(() => {
    const handleAuthReset = () => {
      void client.clear();
    };
    window.addEventListener("collabspace:auth-reset", handleAuthReset);
    return () => {
      window.removeEventListener("collabspace:auth-reset", handleAuthReset);
    };
  }, [client]);

  return <QueryClientProvider client={client}>{children}<Toaster richColors position="top-right" /></QueryClientProvider>;
}

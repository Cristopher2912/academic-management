"use client";
// Providers that run in the browser.
// QueryClient caches server data with TanStack Query.
// ToastProvider announces confirmations and errors.
// SyncTheme applies the theme saved in Zustand.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { SyncTheme } from "@/components/ui/Theme";

export function Providers({ children }: { children: React.ReactNode }) {
  // Create one QueryClient per browser tab.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000, // Server data stays fresh for one minute.
            retry: 1, // Retry network failures once.
            refetchOnWindowFocus: true,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <SyncTheme />
        {children}
      </ToastProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

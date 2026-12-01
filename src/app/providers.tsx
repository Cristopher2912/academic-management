"use client";
// Proveedores que se ejecutan en el navegador (Client Component).
// - QueryClient: caché de datos del servidor (TanStack Query).
// - ToastProvider: confirmaciones y errores flotantes.
// - SincronizarTema: aplica el modo oscuro guardado en Zustand.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { SincronizarTema } from "@/components/ui/Tema";

export function Providers({ children }: { children: React.ReactNode }) {
  // useState garantiza que el QueryClient se cree una sola vez por pestaña.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000, // los datos se consideran frescos 1 minuto
            retry: 1, // un reintento ante errores de red
            refetchOnWindowFocus: true,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <SincronizarTema />
        {children}
      </ToastProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

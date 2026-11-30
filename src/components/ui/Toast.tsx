"use client";
// Notificaciones flotantes (toasts): confirmaciones y errores breves. Se anuncian con aria-live.
import { createContext, useCallback, useContext, useState } from "react";
import { cn } from "@/lib/cn";

type TipoToast = "exito" | "error" | "info";
type Toast = { id: number; tipo: TipoToast; mensaje: string };

const ContextoToast = createContext<(mensaje: string, tipo?: TipoToast) => void>(() => undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const mostrar = useCallback((mensaje: string, tipo: TipoToast = "exito") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, tipo, mensaje }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  return (
    <ContextoToast.Provider value={mostrar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:items-end">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tipo === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto w-full max-w-sm animate-aparecer rounded-card px-4 py-3 text-sm font-medium text-white shadow-lg",
              t.tipo === "exito" && "bg-success",
              t.tipo === "error" && "bg-danger",
              t.tipo === "info" && "bg-brand-700",
            )}
          >
            {t.mensaje}
          </div>
        ))}
      </div>
    </ContextoToast.Provider>
  );
}

/** Uso: const toast = useToast(); toast("Nota guardada"); toast("Error", "error"); */
export const useToast = () => useContext(ContextoToast);

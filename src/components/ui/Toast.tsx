"use client";
// Announce brief toast confirmations and errors with aria-live.
import { createContext, useCallback, useContext, useState } from "react";
import { cn } from "@/lib/cn";

type ToastType = "success" | "error" | "info";
type Toast = { id: number; type: ToastType; message: string };

const ToastContext = createContext<(message: string, type?: ToastType) => void>(() => undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((message: string, type: ToastType = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:items-end">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto w-full max-w-sm animate-appear rounded-card px-4 py-3 text-sm font-medium text-white shadow-lg",
              t.type === "success" && "bg-success",
              t.type === "error" && "bg-danger",
              t.type === "info" && "bg-brand-700",
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* Usage: const toast = useToast(); toast("Grade saved"); toast("Error", "error"); */
export const useToast = () => useContext(ToastContext);

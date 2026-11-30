"use client";
// Modal con el elemento nativo <dialog>: el navegador gestiona el foco, Escape cierra y el fondo queda inerte.
import { useEffect, useId, useRef } from "react";

export function Modal({
  abierto,
  onCerrar,
  titulo,
  children,
}: {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo.open) dialogo.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      onClose={onCerrar}
      aria-labelledby={tituloId}
      className="m-auto w-[min(100%-2rem,32rem)] rounded-card border border-border bg-surface p-0 text-text shadow-xl backdrop:bg-black/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4 dark:border-slate-700">
        <h2 id={tituloId} className="text-lg font-semibold">
          {titulo}
        </h2>
        <button onClick={onCerrar} aria-label="Cerrar" className="min-h-touch min-w-touch rounded-control hover:bg-surface-subtle dark:hover:bg-slate-800">
          ✕
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

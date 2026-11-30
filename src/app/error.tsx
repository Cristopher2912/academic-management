"use client";
// RF-10 / MON-06: error controlado. Al usuario se le muestra un mensaje genérico;
// el detalle técnico nunca se imprime en pantalla.
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Solo el identificador (digest) sirve para buscar el error en los logs del servidor.
    console.error("Error de interfaz", error.digest);
  }, [error]);

  return (
    <main id="contenido" className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Algo salió mal</h1>
      <p className="text-muted dark:text-slate-400" role="alert">
        No pudimos completar la operación. Intenta de nuevo en unos segundos.
      </p>
      <button onClick={reset} className="rounded-lg bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-900">
        Reintentar
      </button>
    </main>
  );
}

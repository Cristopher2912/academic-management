"use client";
/**
 * Botón "Volver" – Milisen Narváez
 * Regresa a la página anterior. Si se abrió la página directamente (sin historial),
 * lleva a la ruta de respaldo para que el usuario nunca quede sin salida.
 */
import { useRouter } from "next/navigation";

export function BotonVolver({ respaldo = "/dashboard", texto = "Volver" }: { respaldo?: string; texto?: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(respaldo))}
      className="inline-flex min-h-touch w-fit items-center gap-2 rounded-control px-3 text-sm font-medium text-brand-700 transition hover:bg-brand-50 dark:text-brand-100 dark:hover:bg-slate-800"
    >
      <span aria-hidden>←</span>
      {texto}
    </button>
  );
}

/** Encabezado de página: botón Volver + título + texto opcional a la derecha (por ejemplo la etiqueta de renderizado). */
export function EncabezadoPagina({
  titulo,
  descripcion,
  respaldo,
  extra,
}: {
  titulo: string;
  descripcion?: React.ReactNode;
  respaldo?: string;
  extra?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-2">
      <BotonVolver respaldo={respaldo} />
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold md:text-3xl">{titulo}</h1>
          {descripcion && <p className="max-w-3xl text-muted dark:text-slate-400">{descripcion}</p>}
        </div>
        {extra}
      </div>
    </header>
  );
}

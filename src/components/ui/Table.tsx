// Tabla responsive: en escritorio es una <table>; en móvil (mobile-first) cada fila es una tarjeta.
import { cn } from "@/lib/cn";

export type Columna<T> = {
  clave: string;
  titulo: string;
  render: (fila: T) => React.ReactNode;
  className?: string;
};

type Props<T> = {
  columnas: Columna<T>[];
  filas: T[];
  claveFila: (fila: T) => string;
  titulo: string; // descripción para lectores de pantalla
  vacio?: string;
};

export function Table<T>({ columnas, filas, claveFila, titulo, vacio = "No hay registros." }: Props<T>) {
  if (filas.length === 0) {
    return <p className="rounded-card border border-dashed border-border p-6 text-center text-muted dark:border-slate-700">{vacio}</p>;
  }
  return (
    <>
      {/* Móvil: tarjetas */}
      <ul className="flex flex-col gap-3 md:hidden" aria-label={titulo}>
        {filas.map((fila) => (
          <li key={claveFila(fila)} className="animate-aparecer rounded-card border border-border bg-surface p-4 dark:border-slate-800 dark:bg-slate-900">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {columnas.map((c) => (
                <div key={c.clave} className="contents">
                  <dt className="font-medium text-muted dark:text-slate-400">{c.titulo}</dt>
                  <dd className="text-right">{c.render(fila)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      {/* Tablet y escritorio: tabla */}
      <div className="hidden overflow-x-auto rounded-card border border-border md:block dark:border-slate-800">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{titulo}</caption>
          <thead className="bg-brand-50 text-brand-900 dark:bg-slate-800 dark:text-slate-100">
            <tr>
              {columnas.map((c) => (
                <th key={c.clave} scope="col" className={cn("px-4 py-3 font-semibold", c.className)}>
                  {c.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface dark:divide-slate-800 dark:bg-slate-900">
            {filas.map((fila) => (
              <tr key={claveFila(fila)} className="hover:bg-surface-subtle dark:hover:bg-slate-800/60">
                {columnas.map((c) => (
                  <td key={c.clave} className={cn("px-4 py-3", c.className)}>
                    {c.render(fila)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Controles de paginación accesibles (RF-05). */
export function Paginacion({
  page,
  totalPages,
  total,
  onCambiar,
}: {
  page: number;
  totalPages: number;
  total: number;
  onCambiar: (page: number) => void;
}) {
  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-2 text-sm">
      <span className="text-muted dark:text-slate-400">
        Página {page} de {totalPages} · {total} registros
      </span>
      <div className="flex gap-2">
        <button
          className="min-h-touch rounded-control border border-border px-3 disabled:opacity-50 dark:border-slate-700"
          onClick={() => onCambiar(page - 1)}
          disabled={page <= 1}
        >
          Anterior
        </button>
        <button
          className="min-h-touch rounded-control border border-border px-3 disabled:opacity-50 dark:border-slate-700"
          onClick={() => onCambiar(page + 1)}
          disabled={page >= totalPages}
        >
          Siguiente
        </button>
      </div>
    </nav>
  );
}

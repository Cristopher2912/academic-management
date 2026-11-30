"use client";
// Barra de búsqueda y filtros común a las pestañas del panel admin.
export function Busqueda({ valor, onCambiar, etiqueta }: { valor: string; onCambiar: (v: string) => void; etiqueta: string }) {
  return (
    <label className="flex flex-1 flex-col gap-1 text-sm font-medium">
      {etiqueta}
      <input
        type="search"
        value={valor}
        onChange={(e) => onCambiar(e.target.value)}
        placeholder="Escribe para buscar..."
        className="min-h-touch rounded-control border border-border bg-surface px-3 dark:border-slate-700 dark:bg-slate-900"
      />
    </label>
  );
}

export function Filtro({
  etiqueta,
  valor,
  onCambiar,
  opciones,
}: {
  etiqueta: string;
  valor: string;
  onCambiar: (v: string) => void;
  opciones: { valor: string; texto: string }[];
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {etiqueta}
      <select
        value={valor}
        onChange={(e) => onCambiar(e.target.value)}
        className="min-h-touch rounded-control border border-border bg-surface px-3 dark:border-slate-700 dark:bg-slate-900"
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>{o.texto}</option>
        ))}
      </select>
    </label>
  );
}

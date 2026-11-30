// Etiqueta visible que evidencia la estrategia de renderizado y CUÁNDO se generó el HTML.
export function EtiquetaRender({ estrategia, detalle }: { estrategia: "SSR" | "SSG" | "ISR" | "CSR"; detalle: string }) {
  const hora = new Date().toLocaleString("es-EC", { timeZone: "America/Guayaquil" });
  return (
    <p className="rounded-full border border-brand-300 bg-brand-50 px-3 py-1 text-xs text-brand-900 dark:border-brand-700 dark:bg-slate-800 dark:text-brand-100">
      <strong>{estrategia}</strong> · generado {hora} · {detalle}
    </p>
  );
}

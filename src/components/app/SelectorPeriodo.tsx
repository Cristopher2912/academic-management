"use client";
// Periodo académico seleccionado: estado GLOBAL del cliente (Zustand). Las consultas de
// TanStack Query lo incluyen en su queryKey, así al cambiarlo se piden los datos del nuevo periodo.
import { useUI } from "@/stores/ui-store";

const PERIODOS = ["2026-2", "2026-1", "2025-2"];

export function SelectorPeriodo() {
  const periodo = useUI((s) => s.periodo);
  const setPeriodo = useUI((s) => s.setPeriodo);
  return (
    <label className="flex items-center gap-1 text-sm">
      <span className="sr-only md:not-sr-only">Periodo</span>
      <select
        value={periodo}
        onChange={(e) => setPeriodo(e.target.value)}
        className="min-h-touch rounded-control border border-border bg-surface px-2 dark:border-slate-700 dark:bg-slate-900"
      >
        {PERIODOS.map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>
    </label>
  );
}

"use client";
// The selected academic period is global client state in Zustand.
// Include it in query keys to fetch fresh data when the period changes.
import { useUI } from "@/stores/ui-store";

const PERIODS = ["2026-2", "2026-1", "2025-2"];

export function PeriodSelector() {
  const period = useUI((s) => s.period);
  const setPeriod = useUI((s) => s.setPeriod);
  return (
    <label className="flex items-center gap-1 text-sm">
      <span className="sr-only md:not-sr-only">Period</span>
      <select
        value={period}
        onChange={(e) => setPeriod(e.target.value)}
        className="min-h-touch rounded-control border border-border bg-surface px-2 dark:border-slate-700 dark:bg-slate-900"
      >
        {PERIODS.map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>
    </label>
  );
}

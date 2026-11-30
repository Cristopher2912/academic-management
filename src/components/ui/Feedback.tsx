// Alertas, insignias y esqueletos de carga (microinteracciones).
import { cn } from "@/lib/cn";

type Tono = "info" | "exito" | "error" | "aviso";

const tonos: Record<Tono, string> = {
  info: "border-brand-300 bg-brand-50 text-brand-900 dark:border-brand-700 dark:bg-slate-800 dark:text-brand-100",
  exito: "border-green-300 bg-green-50 text-success dark:border-green-800 dark:bg-green-950 dark:text-green-200",
  error: "border-red-300 bg-red-50 text-danger dark:border-red-800 dark:bg-red-950 dark:text-red-200",
  aviso: "border-amber-300 bg-amber-50 text-warning dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200",
};

const iconos: Record<Tono, string> = { info: "ℹ", exito: "✓", error: "✕", aviso: "!" };

/** Alerta con texto + icono (el estado no depende solo del color, WCAG 1.4.1). */
export function Alert({ tono = "info", titulo, children }: { tono?: Tono; titulo?: string; children: React.ReactNode }) {
  return (
    <div role={tono === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-card border p-3 text-sm", tonos[tono])}>
      <span aria-hidden className="font-bold">
        {iconos[tono]}
      </span>
      <div>
        {titulo && <p className="font-semibold">{titulo}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Badge({ tono = "info", children }: { tono?: Tono; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold", tonos[tono])}>
      {children}
    </span>
  );
}

/** Esqueleto de carga: muestra la forma del contenido mientras llega (mejor que un spinner). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-control bg-slate-200 dark:bg-slate-800", className)} />;
}

export function CargandoTabla({ filas = 5 }: { filas?: number }) {
  return (
    <div role="status" aria-label="Cargando" className="flex flex-col gap-2">
      {Array.from({ length: filas }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
      <span className="sr-only">Cargando datos...</span>
    </div>
  );
}

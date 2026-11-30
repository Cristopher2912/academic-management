// Tarjeta y variantes de presentación.
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        "rounded-card border border-border bg-surface p-4 shadow-sm md:p-6 dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    />
  );
}

export function CardTitulo({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 {...props} className={cn("text-lg font-semibold text-brand-900 dark:text-white", className)} />;
}

/** Indicador para el dashboard (RF-06). */
export function Indicador({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="text-sm text-muted dark:text-slate-400">{etiqueta}</span>
      <span className="text-3xl font-bold text-brand-700 dark:text-brand-100">{valor}</span>
      {detalle && <span className="text-xs text-muted dark:text-slate-400">{detalle}</span>}
    </Card>
  );
}

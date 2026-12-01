// Botón del sistema de diseño: variantes, tamaño táctil y estado de carga accesible.
import { cn } from "@/lib/cn";

type Variante = "primario" | "secundario" | "peligro" | "fantasma";

const estilos: Record<Variante, string> = {
  primario: "bg-brand-700 text-white hover:bg-brand-900 dark:bg-brand-500 dark:hover:bg-brand-700",
  secundario:
    "border border-border bg-surface text-brand-700 hover:bg-brand-50 dark:border-slate-700 dark:bg-slate-900 dark:text-brand-100 dark:hover:bg-slate-800",
  peligro: "bg-danger text-white hover:opacity-90",
  fantasma: "text-brand-700 hover:bg-brand-50 dark:text-brand-100 dark:hover:bg-slate-800",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante;
  cargando?: boolean;
};

export function Button({ variante = "primario", cargando, disabled, className, children, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={cn(
        "inline-flex min-h-touch items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
        estilos[variante],
        className,
      )}
    >
      {cargando && (
        <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}

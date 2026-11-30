// Campos de formulario accesibles: label asociado, ayuda y error anunciado a lectores de pantalla.
import { forwardRef, useId } from "react";
import { cn } from "@/lib/cn";

const claseControl =
  "min-h-touch w-full rounded-control border bg-surface px-3 text-text placeholder:text-slate-400 dark:bg-slate-900 dark:text-slate-100";

type BaseProps = { label: string; error?: string; ayuda?: string };

function Mensajes({ id, error, ayuda }: { id: string; error?: string; ayuda?: string }) {
  return (
    <>
      {ayuda && (
        <p id={`${id}-ayuda`} className="text-xs text-muted dark:text-slate-400">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-danger dark:text-red-300">
          {error}
        </p>
      )}
    </>
  );
}

function describedBy(id: string, error?: string, ayuda?: string) {
  return [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & BaseProps>(
  function Input({ label, error, ayuda, id, className, ...props }, ref) {
    const generado = useId();
    const idCampo = id ?? generado;
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={idCampo} className="text-sm font-medium">
          {label}
          {props.required && <span aria-hidden className="text-danger"> *</span>}
        </label>
        <input
          ref={ref}
          id={idCampo}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(idCampo, error, ayuda)}
          className={cn(claseControl, error ? "border-danger" : "border-border dark:border-slate-700", className)}
          {...props}
        />
        <Mensajes id={idCampo} error={error} ayuda={ayuda} />
      </div>
    );
  },
);

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & BaseProps & { opciones: { valor: string; texto: string }[] }
>(function Select({ label, error, ayuda, id, opciones, className, ...props }, ref) {
  const generado = useId();
  const idCampo = id ?? generado;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={idCampo} className="text-sm font-medium">
        {label}
        {props.required && <span aria-hidden className="text-danger"> *</span>}
      </label>
      <select
        ref={ref}
        id={idCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(idCampo, error, ayuda)}
        className={cn(claseControl, error ? "border-danger" : "border-border dark:border-slate-700", className)}
        {...props}
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
      <Mensajes id={idCampo} error={error} ayuda={ayuda} />
    </div>
  );
});

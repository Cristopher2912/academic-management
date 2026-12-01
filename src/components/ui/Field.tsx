// Accessible form fields with associated labels, hints, and announced errors.
import { forwardRef, useId } from "react";
import { cn } from "@/lib/cn";

const controlClassName =
  "min-h-touch w-full rounded-control border bg-surface px-3 text-text placeholder:text-slate-400 dark:bg-slate-900 dark:text-slate-100";

type BaseProps = { label: string; error?: string; hint?: string };

function FieldMessages({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted dark:text-slate-400">
          {hint}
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

function describedBy(id: string, error?: string, hint?: string) {
  return [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & BaseProps>(
  function Input({ label, error, hint, id, className, ...props }, ref) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={fieldId} className="text-sm font-medium">
          {label}
          {props.required && <span aria-hidden className="text-danger"> *</span>}
        </label>
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, error, hint)}
          className={cn(controlClassName, error ? "border-danger" : "border-border dark:border-slate-700", className)}
          {...props}
        />
        <FieldMessages id={fieldId} error={error} hint={hint} />
      </div>
    );
  },
);

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & BaseProps & { options: { value: string; text: string }[] }
>(function Select({ label, error, hint, id, options, className, ...props }, ref) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={fieldId} className="text-sm font-medium">
        {label}
        {props.required && <span aria-hidden className="text-danger"> *</span>}
      </label>
      <select
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, error, hint)}
        className={cn(controlClassName, error ? "border-danger" : "border-border dark:border-slate-700", className)}
        {...props}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.text}
          </option>
        ))}
      </select>
      <FieldMessages id={fieldId} error={error} hint={hint} />
    </div>
  );
});

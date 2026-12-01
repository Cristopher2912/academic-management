// Alerts, badges, and loading skeletons.
import { cn } from "@/lib/cn";

type Tone = "info" | "success" | "error" | "warning";

const tones: Record<Tone, string> = {
  info: "border-brand-300 bg-brand-50 text-brand-900 dark:border-brand-700 dark:bg-slate-800 dark:text-brand-100",
  success: "border-green-300 bg-green-50 text-success dark:border-green-800 dark:bg-green-950 dark:text-green-200",
  error: "border-red-300 bg-red-50 text-danger dark:border-red-800 dark:bg-red-950 dark:text-red-200",
  warning: "border-amber-300 bg-amber-50 text-warning dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200",
};

const icons: Record<Tone, string> = { info: "ℹ", success: "✓", error: "✕", warning: "!" };

/* Alert with text and an icon so color is not the only status indicator (WCAG 1.4.1). */
export function Alert({ tone = "info", title, children }: { tone?: Tone; title?: string; children: React.ReactNode }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-card border p-3 text-sm", tones[tone])}>
      <span aria-hidden className="font-bold">
        {icons[tone]}
      </span>
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Badge({ tone = "info", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold", tones[tone])}>
      {children}
    </span>
  );
}

/* Loading skeleton that previews the shape of incoming content. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-control bg-slate-200 dark:bg-slate-800", className)} />;
}

export function LoadingTable({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
      <span className="sr-only">Loading data...</span>
    </div>
  );
}

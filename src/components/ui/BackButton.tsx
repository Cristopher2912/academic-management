"use client";
/** Back button — Milisen Narváez. Use browser history when available and the fallback route for direct visits. */
import { useRouter } from "next/navigation";

export function BackButton({ fallback = "/dashboard", text = "Back" }: { fallback?: string; text?: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className="inline-flex min-h-touch w-fit items-center gap-2 rounded-control px-3 text-sm font-medium text-brand-700 transition hover:bg-brand-50 dark:text-brand-100 dark:hover:bg-slate-800"
    >
      <span aria-hidden>←</span>
      {text}
    </button>
  );
}

/* Page heading with a back button, title, optional description, and optional content on the right. */
export function PageHeader({
  title,
  description,
  fallback,
  extra,
}: {
  title: string;
  description?: React.ReactNode;
  fallback?: string;
  extra?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-2">
      <BackButton fallback={fallback} />
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
          {description && <p className="max-w-3xl text-muted dark:text-slate-400">{description}</p>}
        </div>
        {extra}
      </div>
    </header>
  );
}

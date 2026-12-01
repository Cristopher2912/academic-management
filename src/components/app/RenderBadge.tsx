// Display the rendering strategy and HTML generation time.
export function RenderBadge({ strategy, description }: { strategy: "SSR" | "SSG" | "ISR" | "CSR"; description: string }) {
  const time = new Date().toLocaleString("en-US", { timeZone: "America/Guayaquil" });
  return (
    <p className="rounded-full border border-brand-300 bg-brand-50 px-3 py-1 text-xs text-brand-900 dark:border-brand-700 dark:bg-slate-800 dark:text-brand-100">
      <strong>{strategy}</strong> · generated {time} · {description}
    </p>
  );
}

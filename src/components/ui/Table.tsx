// Responsive table: cards on mobile and a table on desktop.
import { cn } from "@/lib/cn";

export type Column<T> = {
  key: string;
  title: string;
  render: (row: T) => React.ReactNode;
  className?: string;
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  title: string; // Accessible table description.
  empty?: string;
};

export function Table<T>({ columns, rows, rowKey, title, empty = "No records found." }: Props<T>) {
  if (rows.length === 0) {
    return <p className="rounded-card border border-dashed border-border p-6 text-center text-muted dark:border-slate-700">{empty}</p>;
  }
  return (
    <>
      {/* Mobile cards */}
      <ul className="flex flex-col gap-3 md:hidden" aria-label={title}>
        {rows.map((row) => (
          <li key={rowKey(row)} className="animate-appear rounded-card border border-border bg-surface p-4 dark:border-slate-800 dark:bg-slate-900">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {columns.map((c) => (
                <div key={c.key} className="contents">
                  <dt className="font-medium text-muted dark:text-slate-400">{c.title}</dt>
                  <dd className="text-right">{c.render(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      {/* Tablet and desktop table */}
      <div className="hidden overflow-x-auto rounded-card border border-border md:block dark:border-slate-800">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{title}</caption>
          <thead className="bg-brand-50 text-brand-900 dark:bg-slate-800 dark:text-slate-100">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn("px-4 py-3 font-semibold", c.className)}>
                  {c.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-surface dark:divide-slate-800 dark:bg-slate-900">
            {rows.map((row) => (
              <tr key={rowKey(row)} className="hover:bg-surface-subtle dark:hover:bg-slate-800/60">
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4 py-3", c.className)}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Accessible pagination controls (RF-05). */
export function Pagination({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
}) {
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-2 text-sm">
      <span className="text-muted dark:text-slate-400">
        Page {page} of {totalPages} · {total} entries
      </span>
      <div className="flex gap-2">
        <button
          className="min-h-touch rounded-control border border-border px-3 disabled:opacity-50 dark:border-slate-700"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
        >
          Previous
        </button>
        <button
          className="min-h-touch rounded-control border border-border px-3 disabled:opacity-50 dark:border-slate-700"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next
        </button>
      </div>
    </nav>
  );
}

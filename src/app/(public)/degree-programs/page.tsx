/** SSG: Generate this page once during next build and serve static HTML from the CDN. A new build updates the content. */
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { RenderBadge } from "@/components/app/RenderBadge";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Degree programs" };
export const dynamic = "force-static"; // Reject dynamic data access during the build.

export default async function DegreeProgramsPage() {
  const degreePrograms = await db.degreeProgram.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { courses: true } } } });

  return (
    <main id="content" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10">
      <PageHeader
        title="Degree programs"
        fallback="/"
        extra={<RenderBadge strategy="SSG" description="HTML created at build time" />}
      />
      <ul className="grid gap-4 md:grid-cols-2">
        {degreePrograms.map((c) => (
          <li key={c.id}>
            <Link href={`/degree-programs/${c.slug}`} className="block h-full rounded-card border border-border bg-surface p-5 hover:border-brand-500 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold text-brand-700 dark:text-brand-100">{c.name}</h2>
              <p className="mt-1 text-sm text-muted dark:text-slate-400">{c.durationSemesters} semesters · {c.modality}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

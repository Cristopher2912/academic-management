/** SSG dynamic routes: generateStaticParams lists the pages to create at build time. Unknown slugs return 404. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { RenderBadge } from "@/components/app/RenderBadge";
import { PageHeader } from "@/components/ui/BackButton";

export const dynamicParams = false; // Slugs omitted from the build return 404.

export async function generateStaticParams() {
  const degreePrograms = await db.degreeProgram.findMany({ select: { slug: true } });
  return degreePrograms.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const degreeProgram = await db.degreeProgram.findUnique({ where: { slug: (await params).slug }, select: { name: true } });
  return { title: degreeProgram?.name ?? "Degree program" };
}

export default async function DegreeProgramPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const degreeProgram = await db.degreeProgram.findUnique({
    where: { slug },
    include: { courses: { select: { code: true, name: true, credits: true, semester: true }, orderBy: { code: "asc" } } },
  });
  if (!degreeProgram) notFound();

  return (
    <main id="content" className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <PageHeader
        title={degreeProgram.name}
        fallback="/degree-programs"
        extra={<RenderBadge strategy="SSG" description={`route /degree-programs/${slug} generated at build time`} />}
      />
      <p>{degreeProgram.description}</p>
      <p className="text-sm text-muted dark:text-slate-400">{degreeProgram.durationSemesters} semesters · Format {degreeProgram.modality}</p>
      {degreeProgram.courses.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Seventh-semester courses</h2>
          <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {degreeProgram.courses.map((m) => (
              <li key={m.code} className="flex justify-between px-4 py-3 text-sm">
                <span>{m.code} · {m.name}</span>
                <span className="text-muted">{m.credits} credits</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

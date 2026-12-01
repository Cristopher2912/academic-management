/** ISR: Generate static HTML at build time and refresh it after 60 seconds. Publishing invalidates the announcements tag and route for the next visit. */
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { RenderBadge } from "@/components/app/RenderBadge";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Announcements" };
export const revalidate = 60;

// Cache the query with the announcements tag.
const getAnnouncements = unstable_cache(
  () => db.announcement.findMany({ orderBy: { publishedAt: "desc" }, take: 20 }),
  ["announcements-publicos"],
  { tags: ["announcements"], revalidate: 60 },
);

export default async function AnnouncementsPage() {
  const announcements = await getAnnouncements();
  return (
    <main id="content" className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <PageHeader
        title="University announcements"
        fallback="/"
        extra={<RenderBadge strategy="ISR" description="regenerated every 60 seconds or when published" />}
      />
      <ul className="flex flex-col gap-4">
        {announcements.map((a) => (
          <li key={a.id} className="rounded-card border border-border bg-surface p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold">{a.title}</h2>
            <p className="text-xs text-muted dark:text-slate-400">
              {new Date(a.publishedAt).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "America/Guayaquil" })}
            </p>
            <p className="mt-2">{a.content}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

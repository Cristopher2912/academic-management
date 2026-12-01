/** SSR uses session cookies on each request. TanStack Query prefetches data into the HTML and hydrates the browser cache without a duplicate request. */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { getSessionUser } from "@/server/authz";
import { studentGradeKeys, studentGrades } from "@/server/services/student-grades";
import { RenderBadge } from "@/components/app/RenderBadge";
import { StudentGradesTable } from "@/components/app/StudentGradesTable";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "My grades" };
export const dynamic = "force-dynamic"; // Private session data is never cached.

const CURRENT_PERIOD = "2026-2";

export default async function MyGradesPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "STUDENT") redirect("/dashboard?denied=1");

  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({
    queryKey: studentGradeKeys(user.id, CURRENT_PERIOD),
    queryFn: () => studentGrades(user.id, CURRENT_PERIOD),
  });

  return (
    <main id="content" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <PageHeader
        title="My grades"
        extra={<RenderBadge strategy="SSR" description="HTML generated on the server for your session" />}
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <StudentGradesTable studentId={user.id} />
      </HydrationBoundary>
    </main>
  );
}

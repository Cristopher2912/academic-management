import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/server/authz";
import { DemoMuiClient } from "./DemoLoader";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Demo: Material UI" };

// Calculate the report on the server and send totals to the browser.
export default async function DemoMuiPage() {
  const user = await getSessionUser();
  if (!user || user.role === "STUDENT") redirect("/login");

  const courses = await db.course.findMany({
    where: user.role === "TEACHER" ? { teacherId: user.id } : {},
    include: {
      teacher: { select: { name: true } },
      enrollments: { select: { grades: { select: { value: true } }, attendanceRecords: { select: { state: true } } } },
    },
    orderBy: { code: "asc" },
  });

  const rows = courses.map((m) => {
    const grades = m.enrollments.flatMap((x) => x.grades.map((n) => Number(n.value)));
    const attendanceRows = m.enrollments.flatMap((x) => x.attendanceRecords);
    return {
      code: m.code,
      course: m.name,
      teacher: m.teacher.name,
      students: m.enrollments.length,
      average: grades.length ? grades.reduce((a, b) => a + b, 0) / grades.length : 0,
      attendance: attendanceRows.length ? Math.round((attendanceRows.filter((a) => a.state !== "ABSENT").length / attendanceRows.length) * 100) : 0,
    };
  });

  return (
    <main id="content" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <PageHeader title="Reports with Material UI" description="Performance and attendance by course using real data, with a custom theme in university colors." />
      <DemoMuiClient rows={rows} />
      <p className="text-sm text-muted dark:text-slate-400">
        Customization evaluated: university colors, borders, typography, MUI dark mode, and an override for
        <code> MuiTableCell</code>. Advantage: a large, mature component library. Limitation: the Material look is highly recognizable, and
        its styles are calculated at runtime (Emotion).
      </p>
    </main>
  );
}

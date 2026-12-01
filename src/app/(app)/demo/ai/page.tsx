import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/server/authz";
import { studentSummary } from "@/server/ai";
import { Card, CardTitle } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { AIAnalyzer } from "./AIAnalyzer";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Demo: AI-assisted interface" };

export default async function DemoAIPage({ searchParams }: { searchParams: Promise<{ studentId?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?callbackUrl=/demo/ai");

  // Students see themselves; teachers and administrators select a student.
  const students =
    user.role === "STUDENT"
      ? []
      : await db.user.findMany({
          where: { role: "STUDENT", ...(user.role === "TEACHER" && { enrollments: { some: { course: { teacherId: user.id } } } }) },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        });
  const { studentId: requested } = await searchParams;
  const studentId = user.role === "STUDENT" ? user.id : (students.find((e) => e.id === requested) ?? students[0])?.id;
  const summary = studentId ? await studentSummary(studentId) : null;

  return (
    <main id="content" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <PageHeader title="Performance assistant" description="Analyze grades and attendance to get feedback on strengths, alerts, and recommendations." />

      {students.length > 0 && (
        <form className="flex flex-col gap-2 md:flex-row md:items-end">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Student
            <select name="studentId" defaultValue={studentId} className="min-h-touch rounded-control border border-border bg-surface px-3 dark:border-slate-700 dark:bg-slate-900">
              {students.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </label>
          <button className="min-h-touch rounded-control border border-border px-4 dark:border-slate-700">View</button>
        </form>
      )}

      {summary && studentId && (
        <Card className="flex flex-col gap-4">
          <CardTitle>
            Average {summary.overallAverage.toFixed(2)} · Attendance {summary.overallAttendance}%
          </CardTitle>
          <Table
            title="Summary by course"
            columns={[
              { key: "m", title: "Course", render: (f) => f.course },
              { key: "p1", title: "Midterm 1", render: (f) => f.midterm1?.toFixed(2) ?? "—" },
              { key: "p2", title: "Midterm 2", render: (f) => f.midterm2?.toFixed(2) ?? "—" },
              { key: "fi", title: "Final", render: (f) => f.final?.toFixed(2) ?? "pending" },
              { key: "p", title: "Average", render: (f) => f.average.toFixed(2) },
              { key: "a", title: "Attendance", render: (f) => `${f.attendance}%` },
            ]}
            rows={summary.courses}
            rowKey={(f) => f.course}
          />
          <AIAnalyzer studentId={studentId} />
        </Card>
      )}

      <details className="rounded-card border border-border bg-surface p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
        <summary className="cursor-pointer font-semibold">How does it work, and what are its limits?</summary>
        <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-muted dark:text-slate-400">
          <li>With a Gemini key (<code>AI_API_KEY</code>), AI writes the analysis; otherwise, a rules engine uses the same data.</li>
          <li>Only courses, grades, and percentages are sent; names, emails, and identifiers are excluded.</li>
          <li>The AI response is validated before it is displayed. If it fails or takes more than 10 seconds, the rules engine is used.</li>
          <li>This is a suggestion: it does not determine or change grades, and it is not saved.</li>
          <li>It assumes the course grade is the average of three assessments and the passing grade is 7.</li>
        </ul>
      </details>
    </main>
  );
}

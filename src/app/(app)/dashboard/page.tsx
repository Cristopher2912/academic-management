/** Dashboard — Cristopher Alquinga (RF-06). SSR calculates user-specific indicators; recent activity loads in the browser with CSR. */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/authz";
import { getIndicators } from "@/server/services/dashboard";
import { Card, CardTitle, Indicator } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Feedback";
import { RecentActivity } from "@/components/app/RecentActivity";
import { RenderBadge } from "@/components/app/RenderBadge";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { denied } = await searchParams;
  const data = await getIndicators(user);

  return (
    <main id="content" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
        <h1 className="text-2xl font-bold">Hello, {user.name.split(" ")[0]}</h1>
        <RenderBadge strategy="SSR" description="Indicators calculated on the server for this request" />
      </div>

      {denied && <Alert tone="warning">You do not have permission to open that section.</Alert>}

      <section aria-label="Indicators" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Indicator label="Overall average" value={data.overallAverage.toFixed(2)} description="out of 10" />
        <Indicator label="Attendance" value={`${data.attendance}%`} description="present or late" />
        <Indicator label="Courses" value={String(data.courses)} />
        {user.role === "STUDENT" ? (
          <Indicator label="Recorded grades" value={String(data.recordedGrades)} />
        ) : (
          <Indicator label="Students" value={String(data.students)} />
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Card className="flex flex-col gap-4">
          <CardTitle>Average by course</CardTitle>
          {/* HTML/CSS bar chart with accessible text values. */}
          <ul className="flex flex-col gap-3">
            {data.byCourse.map((m) => (
              <li key={m.code} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{m.code} · {m.name}</span>
                  <span className="font-semibold">{m.average.toFixed(2)}</span>
                </div>
                <div className="h-3 rounded-full bg-brand-50 dark:bg-slate-800" aria-hidden>
                  <div
                    className={m.average >= 7 ? "h-3 rounded-full bg-brand-700 dark:bg-brand-300" : "h-3 rounded-full bg-warning"}
                    style={{ width: `${(m.average / 10) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <RecentActivity />
      </div>
    </main>
  );
}

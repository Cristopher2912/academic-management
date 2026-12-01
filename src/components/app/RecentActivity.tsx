"use client";
// Fetch this block in the browser with TanStack Query (visible in Network).
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useUI } from "@/stores/ui-store";
import { Card, CardTitle } from "@/components/ui/Card";
import { Alert, Badge, LoadingTable } from "@/components/ui/Feedback";

type Grade = { id: string; type: string; value: number; student: { name: string }; course: { code: string }; updatedAt: string };

export function RecentActivity() {
  const period = useUI((s) => s.period);
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["grades", "recent", period],
    queryFn: () => api<{ data: Grade[] }>(`/api/grades?period=${period}&pageSize=5`),
  });

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <CardTitle>Recent activity</CardTitle>
        <Badge>CSR</Badge>
      </div>
      {isPending && <LoadingTable rows={3} />}
      {error && (
        <Alert tone="error">
          {error.message}{" "}
          <button className="underline" onClick={() => refetch()}>Try again</button>
        </Alert>
      )}
      {data && (
        <ul className="flex flex-col divide-y divide-border text-sm dark:divide-slate-800">
          {data.data.map((n) => (
            <li key={n.id} className="flex justify-between gap-2 py-2">
              <span>
                {n.course.code} · {n.type.replace("MIDTERM", "Midterm ")} · {n.student.name}
              </span>
              <span className="font-semibold">{n.value.toFixed(2)}</span>
            </li>
          ))}
          {data.data.length === 0 && <li className="py-2 text-muted">No grades in {period}.</li>}
        </ul>
      )}
    </Card>
  );
}

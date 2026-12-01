"use client";
// Reuse server-prefetched data with the same query key and keep it synchronized.
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useUI } from "@/stores/ui-store";
import { Table } from "@/components/ui/Table";
import { Alert, Badge, LoadingTable } from "@/components/ui/Feedback";

type Grade = { id: string; type: string; value: number; course: { code: string; name: string } };

const typeLabel: Record<string, string> = { MIDTERM1: "Midterm 1", MIDTERM2: "Midterm 2", FINAL: "Final" };

export function StudentGradesTable({ studentId }: { studentId: string }) {
  const period = useUI((s) => s.period);
  const { data, isPending, error } = useQuery({
    queryKey: ["grades", "student", studentId, period],
    queryFn: () => api<{ data: Grade[] }>(`/api/grades?studentId=${studentId}&period=${period}&pageSize=50`),
  });

  if (isPending) return <LoadingTable />;
  if (error) return <Alert tone="error">{error.message}</Alert>;

  const average = data.data.length ? data.data.reduce((a, n) => a + n.value, 0) / data.data.length : 0;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">
        Period <strong>{period}</strong> · Average <strong>{average.toFixed(2)}</strong>
      </p>
      <Table
        title={`Grades for period ${period}`}
        columns={[
          { key: "course", title: "Course", render: (n) => `${n.course.code} · ${n.course.name}` },
          { key: "type", title: "Assessment", render: (n) => typeLabel[n.type] },
          {
            key: "value",
            title: "Grade",
            className: "text-right",
            render: (n) => <Badge tone={n.value >= 7 ? "success" : "warning"}>{n.value.toFixed(2)} {n.value >= 7 ? "✓" : "!"}</Badge>,
          },
        ]}
        rows={data.data}
        rowKey={(n) => n.id}
        empty={`You have no grades for period ${period}.`}
      />
    </div>
  );
}

"use client";
// Teacher view for selecting a course, recording grades, and reviewing published grades.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useUI } from "@/stores/ui-store";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge, LoadingTable, Alert } from "@/components/ui/Feedback";
import { Table, type Column } from "@/components/ui/Table";
import { CourseSelector } from "./CourseSelector";
import { GradeForm } from "./GradeForm";

type Enrollment = { id: string; student: { name: string } };
type Grade = { id: string; type: string; value: number; student: { name: string }; updatedAt: string };

const columns: Column<Grade>[] = [
  { key: "est", title: "Student", render: (n) => n.student.name },
  { key: "type", title: "Type", render: (n) => n.type.replace("MIDTERM", "Midterm ") },
  {
    key: "value",
    title: "Grade",
    className: "text-right",
    render: (n) => <Badge tone={n.value >= 7 ? "success" : "warning"}>{n.value.toFixed(2)}</Badge>,
  },
];

export function GradeManagement() {
  const [courseId, setCourseId] = useState("");
  const period = useUI((s) => s.period);

  const enrollments = useQuery({
    queryKey: ["enrollments", courseId, period],
    queryFn: () => api<{ data: Enrollment[] }>(`/api/enrollments?courseId=${courseId}&period=${period}&pageSize=50`),
    enabled: courseId !== "",
  });

  const grades = useQuery({
    queryKey: ["grades", courseId, period],
    queryFn: () => api<{ data: Grade[] }>(`/api/grades?courseId=${courseId}&period=${period}&pageSize=50`),
    enabled: courseId !== "",
  });

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <CardTitle>Record a grade</CardTitle>
        <CourseSelector value={courseId} onChange={setCourseId} />
        {enrollments.data && <GradeForm enrollments={enrollments.data.data} />}
      </Card>

      {courseId && (
        <section aria-labelledby="title-grades" className="flex flex-col gap-3">
          <h2 id="title-grades" className="text-lg font-semibold">Recorded grades – period {period}</h2>
          {grades.isPending && <LoadingTable />}
          {grades.error && <Alert tone="error">{grades.error.message}</Alert>}
          {grades.data && <Table title="Recorded grades" columns={columns} rows={grades.data.data} rowKey={(n) => n.id} />}
        </section>
      )}
    </div>
  );
}

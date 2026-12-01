"use client";
import { useState } from "react";
import { useDebounce, useList, useResourceMutation, sendJson } from "@/lib/query/hooks";
import { useUI } from "@/stores/ui-store";
import { Table, Pagination } from "@/components/ui/Table";
import { Alert, LoadingTable } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { SearchField, FilterField } from "./Toolbar";

type Enrollment = { id: string; period: string; student: { name: string; email: string }; course: { code: string; name: string } };
type SelectOption = { id: string; name: string; code?: string };

export function EnrollmentsTab() {
  const period = useUI((s) => s.period); // Global period selected in the header.
  // Reset pagination and filters when the period changes.
  return <EnrollmentList key={period} period={period} />;
}

function EnrollmentList({ period }: { period: string }) {
  const [q, setQ] = useState("");
  const [courseId, setCourseId] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);

  const courses = useList<SelectOption>("courses", { pageSize: 50 });
  const { data, isPending, error } = useList<Enrollment>("enrollments", { q: useDebounce(q), courseId, period, page, pageSize: 10 });
  const cancelEnrollment = useResourceMutation("enrollments", (id: string) => sendJson(`/api/enrollments/${id}`, "DELETE"), "Enrollment canceled.", ["courses"]);

  const courseOptions = [{ value: "", text: "All" }, ...(courses.data?.data ?? []).map((m) => ({ value: m.id, text: `${m.code} – ${m.name}` }))];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <SearchField label="Search students" value={q} onChange={(v) => { setQ(v); setPage(1); }} />
        <FilterField label="Course" value={courseId} onChange={(v) => { setCourseId(v); setPage(1); }} options={courseOptions} />
        <Button onClick={() => setCreating(true)}>Enroll</Button>
      </div>
      <p className="text-sm text-muted dark:text-slate-400">Period: {period} (change it in the header)</p>
      {isPending && <LoadingTable />}
      {error && <Alert tone="error">{error.message}</Alert>}
      {data && (
        <>
          <Table
            title="Enrollments"
            rows={data.data}
            rowKey={(m) => m.id}
            columns={[
              { key: "est", title: "Student", render: (m) => m.student.name },
              { key: "mat", title: "Course", render: (m) => `${m.course.code} – ${m.course.name}` },
              { key: "per", title: "Period", render: (m) => m.period },
              { key: "acc", title: "Actions", render: (m) => <Button variant="ghost" onClick={() => cancelEnrollment.mutate(m.id)}>Cancel enrollment</Button> },
            ]}
          />
          <Pagination {...data.meta} onChange={setPage} />
        </>
      )}
      <NewEnrollment open={creating} onClose={() => setCreating(false)} period={period} courses={courseOptions.slice(1)} />
    </section>
  );
}

function NewEnrollment({ open, onClose, period, courses }: { open: boolean; onClose: () => void; period: string; courses: { value: string; text: string }[] }) {
  const [studentId, setStudentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const students = useList<SelectOption>("users", { role: "STUDENT", pageSize: 50 });
  const createRecord = useResourceMutation("enrollments", (d: object) => sendJson("/api/enrollments", "POST", d), "Student enrolled.", ["courses"]);

  return (
    <Modal open={open} onClose={onClose} title={`Enroll in ${period}`}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          createRecord.mutate({ studentId, courseId, period }, { onSuccess: onClose });
        }}
      >
        <Select label="Student" required value={studentId} onChange={(e) => setStudentId(e.target.value)}
          options={[{ value: "", text: "Select..." }, ...(students.data?.data ?? []).map((u) => ({ value: u.id, text: u.name }))]} />
        <Select label="Course" required value={courseId} onChange={(e) => setCourseId(e.target.value)} options={[{ value: "", text: "Select..." }, ...courses]} />
        <Button type="submit" loading={createRecord.isPending} disabled={!studentId || !courseId}>Enroll</Button>
      </form>
    </Modal>
  );
}

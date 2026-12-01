"use client";
import { useState } from "react";
import { useDebounce, useList, useResourceMutation, sendJson } from "@/lib/query/hooks";
import { ApiError } from "@/lib/api-client";
import { Table, Pagination } from "@/components/ui/Table";
import { Alert, LoadingTable } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { SearchField } from "./Toolbar";
import { DeleteConfirmation } from "./DeleteConfirmation";

type Course = { id: string; code: string; name: string; credits: number; teacher: { name: string }; _count: { enrollments: number } };

export function CoursesTab() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<Course | null>(null);
  const { data, isPending, error } = useList<Course>("courses", { q: useDebounce(q), page, pageSize: 10 });
  const deleteRecord = useResourceMutation("courses", (id: string) => sendJson(`/api/courses/${id}`, "DELETE"), "Course deleted.", ["enrollments"]);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <SearchField label="Search by code or name" value={q} onChange={(v) => { setQ(v); setPage(1); }} />
        <Button onClick={() => setCreating(true)}>New course</Button>
      </div>
      {isPending && <LoadingTable />}
      {error && <Alert tone="error">{error.message}</Alert>}
      {data && (
        <>
          <Table
            title="Courses"
            rows={data.data}
            rowKey={(m) => m.id}
            columns={[
              { key: "code", title: "Code", render: (m) => m.code },
              { key: "name", title: "Course", render: (m) => m.name },
              { key: "teacher", title: "Teacher", render: (m) => m.teacher.name },
              { key: "mat", title: "Enrolled students", className: "text-right", render: (m) => m._count.enrollments },
              { key: "acc", title: "Actions", render: (m) => <Button variant="ghost" onClick={() => setToDelete(m)}>Delete</Button> },
            ]}
          />
          <Pagination {...data.meta} onChange={setPage} />
        </>
      )}
      <NewCourse open={creating} onClose={() => setCreating(false)} />
      <DeleteConfirmation
        open={toDelete !== null}
        text={`Delete ${toDelete?.code} – ${toDelete?.name}? Its enrollments and grades will also be deleted.`}
        loading={deleteRecord.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && deleteRecord.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}
      />
    </section>
  );
}

function NewCourse({ open, onClose }: { open: boolean; onClose: () => void }) {
  const empty = { code: "", name: "", credits: "3", semester: "7", teacherId: "" };
  const [data, setData] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const teachers = useList<{ id: string; name: string }>("users", { role: "TEACHER", pageSize: 50 });
  const createRecord = useResourceMutation("courses", (d: typeof empty) => sendJson("/api/courses", "POST", d), "Course created.");

  const field = (k: keyof typeof empty) => ({
    value: data[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setData({ ...data, [k]: e.target.value }),
    error: errors[k],
  });

  return (
    <Modal open={open} onClose={onClose} title="New course">
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setErrors({});
          createRecord.mutate(data, {
            onSuccess: () => { setData(empty); onClose(); },
            onError: (err) => err instanceof ApiError && err.fields && setErrors(Object.fromEntries(err.fields.map((c) => [c.field, c.message]))),
          });
        }}
      >
        <Input label="Code" required placeholder="PW-701" {...field("code")} />
        <Input label="Name" required {...field("name")} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Credits" type="number" min={1} max={10} required {...field("credits")} />
          <Input label="Semester" type="number" min={1} max={10} required {...field("semester")} />
        </div>
        <Select
          label="Teacher"
          required
          options={[{ value: "", text: "Select..." }, ...(teachers.data?.data ?? []).map((d) => ({ value: d.id, text: d.name }))]}
          {...field("teacherId")}
        />
        <Button type="submit" loading={createRecord.isPending}>Create</Button>
      </form>
    </Modal>
  );
}

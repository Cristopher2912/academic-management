"use client";
import { useState } from "react";
import { useDebounce, useList, useResourceMutation, sendJson } from "@/lib/query/hooks";
import { ApiError } from "@/lib/api-client";
import { Table, Pagination } from "@/components/ui/Table";
import { Alert, Badge, LoadingTable } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { SearchField, FilterField } from "./Toolbar";
import { DeleteConfirmation } from "./DeleteConfirmation";

type UserRecord = { id: string; name: string; email: string; role: "ADMIN" | "TEACHER" | "STUDENT"; active: boolean };
const ROLES = [
  { value: "", text: "All" },
  { value: "ADMIN", text: "Administrator" },
  { value: "TEACHER", text: "Teacher" },
  { value: "STUDENT", text: "Student" },
];

export function UsersTab() {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<UserRecord | null>(null);
  const search = useDebounce(q);

  const { data, isPending, error, isFetching } = useList<UserRecord>("users", { q: search, role, page, pageSize: 10 });

  const toggleActive = useResourceMutation("users", (u: UserRecord) => sendJson(`/api/users/${u.id}`, "PATCH", { active: !u.active }), "User updated.");
  const deleteRecord = useResourceMutation("users", (id: string) => sendJson(`/api/users/${id}`, "DELETE"), "User deleted.");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <SearchField label="Search by name or email" value={q} onChange={(v) => { setQ(v); setPage(1); }} />
        <FilterField label="Role" value={role} onChange={(v) => { setRole(v); setPage(1); }} options={ROLES} />
        <Button onClick={() => setCreating(true)}>New user</Button>
      </div>

      {isPending && <LoadingTable />}
      {error && <Alert tone="error">{error.message}</Alert>}
      {data && (
        <div className={isFetching ? "opacity-60 transition" : "transition"}>
          <Table
            title="Users"
            rows={data.data}
            rowKey={(u) => u.id}
            columns={[
              { key: "name", title: "Name", render: (u) => u.name },
              { key: "email", title: "Email", render: (u) => u.email },
              { key: "role", title: "Role", render: (u) => <Badge>{u.role}</Badge> },
              { key: "state", title: "Status", render: (u) => <Badge tone={u.active ? "success" : "warning"}>{u.active ? "Active" : "Inactive"}</Badge> },
              {
                key: "acciones",
                title: "Actions",
                render: (u) => (
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" onClick={() => toggleActive.mutate(u)}>{u.active ? "Deactivate" : "Activate"}</Button>
                    <Button variant="ghost" onClick={() => setToDelete(u)} aria-label={`Delete ${u.name}`}>Delete</Button>
                  </div>
                ),
              },
            ]}
          />
          <div className="mt-3">
            <Pagination {...data.meta} onChange={setPage} />
          </div>
        </div>
      )}

      <NewUser open={creating} onClose={() => setCreating(false)} />
      <DeleteConfirmation
        open={toDelete !== null}
        text={`Delete ${toDelete?.name}?`}
        loading={deleteRecord.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && deleteRecord.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}
      />
    </section>
  );
}

function NewUser({ open, onClose }: { open: boolean; onClose: () => void }) {
  const empty = { name: "", email: "", password: "", role: "STUDENT" };
  const [data, setData] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const createRecord = useResourceMutation("users", (d: typeof empty) => sendJson("/api/users", "POST", d), "User created.");

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    createRecord.mutate(data, {
      onSuccess: () => { setData(empty); onClose(); },
      // Show server validation errors beside their fields.
      onError: (err) => err instanceof ApiError && err.fields && setErrors(Object.fromEntries(err.fields.map((c) => [c.field, c.message]))),
    });
  };
  const field = (k: keyof typeof empty) => ({ value: data[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setData({ ...data, [k]: e.target.value }), error: errors[k] });

  return (
    <Modal open={open} onClose={onClose} title="New user">
      <form onSubmit={send} noValidate className="flex flex-col gap-3">
        <Input label="Name" required {...field("name")} />
        <Input label="Email" type="email" required {...field("email")} />
        <Input label="Password" type="password" required hint="At least 8 characters, including letters and numbers" {...field("password")} />
        <Select label="Role" required options={ROLES.slice(1)} {...field("role")} />
        <Button type="submit" loading={createRecord.isPending}>Create</Button>
      </form>
    </Modal>
  );
}

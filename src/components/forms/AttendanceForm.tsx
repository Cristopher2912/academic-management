"use client";
/** Attendance form — Milisen Narváez. React Hook Form useFieldArray creates one radio group per student using the shared server validation schema. */
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { attendanceCreateSchema } from "@/lib/validation/attendance";
import { api, sendJson } from "@/lib/api-client";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Alert, LoadingTable } from "@/components/ui/Feedback";
import { useToast } from "@/components/ui/Toast";
import { CourseSelector } from "./CourseSelector";

type AttendanceRow = { enrollmentId: string; student: { name: string }; attendanceRecords: { state: string }[] };
const STATES = [
  { value: "PRESENT", text: "Present" },
  { value: "LATE", text: "Late" },
  { value: "ABSENT", text: "Absent" },
] as const;

const today = () => new Date().toISOString().slice(0, 10);

export function AttendanceForm() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [courseId, setCourseId] = useState("");
  const [date, setDate] = useState(today());

  const list = useQuery({
    queryKey: ["attendance", courseId, date],
    queryFn: () => api<{ data: AttendanceRow[] }>(`/api/attendance?courseId=${courseId}&date=${date}`),
    enabled: courseId !== "",
  });

  const { control, register, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(attendanceCreateSchema),
    defaultValues: { courseId: "", date: today(), entries: [] as { enrollmentId: string; state: "PRESENT" | "ABSENT" | "LATE" }[] },
  });
  const { fields } = useFieldArray({ control, name: "entries" });

  // Populate the form from the server list, defaulting to Present.
  useEffect(() => {
    if (!list.data) return;
    reset({
      courseId,
      date,
      entries: list.data.data.map((f) => ({
        enrollmentId: f.enrollmentId,
        state: (f.attendanceRecords[0]?.state as "PRESENT" | "ABSENT" | "LATE") ?? "PRESENT",
      })),
    });
  }, [list.data, courseId, date, reset]);

  const save = useMutation({
    mutationFn: (data: unknown) => sendJson<{ savedCount: number }>("/api/attendance", "POST", data),
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: ["attendance", courseId] });
      toast(`Attendance saved: ${r.savedCount} students.`);
    },
    onError: (e) => toast(e.message, "error"),
  });

  const names = new Map(list.data?.data.map((f) => [f.enrollmentId, f.student.name]));

  return (
    <Card className="flex flex-col gap-4">
      <CardTitle>Take attendance</CardTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <CourseSelector value={courseId} onChange={setCourseId} />
        <Input label="Date" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
      </div>

      {list.isFetching && <LoadingTable rows={4} />}
      {list.error && <Alert tone="error">{list.error.message}</Alert>}

      {list.data && !list.isFetching && (
        <form onSubmit={handleSubmit((d) => save.mutate(d))} noValidate className="flex flex-col gap-3">
          <ul className="flex flex-col divide-y divide-border dark:divide-slate-800">
            {fields.map((field, i) => (
              <li key={field.id} className="py-3">
                <fieldset className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <legend className="font-medium">{names.get(field.enrollmentId)}</legend>
                  <div className="flex gap-2">
                    {STATES.map((e) => (
                      <label
                        key={e.value}
                        className="flex min-h-touch cursor-pointer items-center gap-2 rounded-control border border-border px-3 has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 dark:border-slate-700 dark:has-[:checked]:bg-slate-800"
                      >
                        <input type="radio" value={e.value} {...register(`entries.${i}.state`)} className="accent-brand-700" />
                        {e.text}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </li>
            ))}
          </ul>
          {formState.errors.entries && <Alert tone="error">Check the attendance list.</Alert>}
          <Button type="submit" loading={save.isPending} disabled={fields.length === 0} className="self-end">
            Save attendance
          </Button>
        </form>
      )}
    </Card>
  );
}

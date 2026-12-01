"use client";
/** Grade form — Milisen Narváez. React Hook Form uses the shared Zod schema, accessible errors, and TanStack Query mutation invalidation. */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { gradeCreateSchema } from "@/lib/validation/grades";
import { sendJson, ApiError } from "@/lib/api-client";
import { Input, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type Enrollment = { id: string; student: { name: string } };

export function GradeForm({ enrollments }: { enrollments: Enrollment[] }) {
  const toast = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(gradeCreateSchema),
    defaultValues: { enrollmentId: "", type: "MIDTERM1" as const, value: "" as unknown as number },
    mode: "onBlur", // Validate when the field loses focus.
  });

  const save = useMutation({
    mutationFn: (data: { enrollmentId: string; type: string; value: number }) => sendJson("/api/grades", "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["grades"] }); // Refresh cached grades after saving.
      toast("Grade saved. The student has been notified.");
      reset({ enrollmentId: "", type: "MIDTERM1", value: "" as unknown as number });
    },
    onError: (error) => {
      // Show server validation errors beside their fields.
      if (error instanceof ApiError && error.fields) {
        error.fields.forEach((c) => setError(c.field as "value", { message: c.message }));
      }
      toast(error.message, "error");
    },
  });

  return (
    <form onSubmit={handleSubmit((d) => save.mutateAsync(d).catch(() => undefined))} noValidate className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
      <Select
        label="Student"
        required
        error={errors.enrollmentId?.message && "Select a student"}
        options={[{ value: "", text: "Select..." }, ...enrollments.map((m) => ({ value: m.id, text: m.student.name }))]}
        {...register("enrollmentId")}
      />
      <Select
        label="Type"
        required
        error={errors.type?.message}
        options={[
          { value: "MIDTERM1", text: "Midterm 1" },
          { value: "MIDTERM2", text: "Midterm 2" },
          { value: "FINAL", text: "Final" },
        ]}
        {...register("type")}
      />
      <Input label="Grade (0 to 10)" required type="number" inputMode="decimal" step="0.01" min={0} max={10} error={errors.value?.message} {...register("value")} />
      <Button type="submit" loading={isSubmitting || save.isPending}>
        Save
      </Button>
    </form>
  );
}

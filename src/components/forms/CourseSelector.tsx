"use client";
// Teacher course selector; the API filters courses by role.
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Select } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Feedback";

type Course = { id: string; code: string; name: string };

export function CourseSelector({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { data, isPending, error } = useQuery({
    queryKey: ["courses", "mias"],
    queryFn: () => api<{ data: Course[] }>("/api/courses?pageSize=50"),
  });

  if (isPending) return <Skeleton className="h-16 w-full" />;
  if (error) return <p role="alert" className="text-danger">{error.message}</p>;

  return (
    <Select
      label="Course"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={[
        { value: "", text: "Select a course" },
        ...data.data.map((m) => ({ value: m.id, text: `${m.code} – ${m.name}` })),
      ]}
    />
  );
}

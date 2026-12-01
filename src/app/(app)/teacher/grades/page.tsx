import type { Metadata } from "next";
import { GradeManagement } from "@/components/forms/GradeManagement";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Record grades" };

export default function TeacherGradesPage() {
  return (
    <main id="content" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
      <PageHeader title="My course grades" description="Choose a course, record grades, and review published grades. Students are notified immediately." />
      <GradeManagement />
    </main>
  );
}

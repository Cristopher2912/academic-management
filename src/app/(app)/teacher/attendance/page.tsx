import type { Metadata } from "next";
import { AttendanceForm } from "@/components/forms/AttendanceForm";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Attendance" };

export default function AttendancePage() {
  return (
    <main id="content" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <PageHeader title="Attendance" description="Mark attendance for the class and save it in one step." />
      <AttendanceForm />
    </main>
  );
}

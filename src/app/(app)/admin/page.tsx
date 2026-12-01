import type { Metadata } from "next";
import { AdminPanel } from "@/components/app/admin/AdminPanel";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Administration" };

export default function AdminPage() {
  return (
    <main id="content" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <PageHeader
        title="Administration"
        extra={
        <p className="rounded-full border border-brand-300 bg-brand-50 px-3 py-1 text-xs text-brand-900 dark:border-brand-700 dark:bg-slate-800 dark:text-brand-100">
          <strong>CSR</strong> · data requested from the browser
        </p>
        }
      />
      <AdminPanel />
    </main>
  );
}

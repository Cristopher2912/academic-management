import type { Metadata } from "next";
import { FormComparison } from "./FormComparison";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Demo: Formik vs React Hook Form" };

export default function DemoFormikPage() {
  return (
    <main id="content" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <PageHeader
        title="Formik vs React Hook Form"
        description="The same form built with both libraries. Measured on /demo/formik: Formik triggers 22 renders while typing 10 characters (re-rendering on every keystroke), whereas React Hook Form triggers 0 keystroke renders (1 total commit on mount/focus)."
      />
      <FormComparison />
    </main>
  );
}
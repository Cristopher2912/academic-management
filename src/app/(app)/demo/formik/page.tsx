import type { Metadata } from "next";
import { FormComparison } from "./FormComparison";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Demo: Formik vs React Hook Form" };

export default function DemoFormikPage() {
  return (
    <main id="content" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <PageHeader
        title="Formik vs React Hook Form"
        description="The same form built with both libraries. Type in each and compare the render counts: Formik renders on every keystroke, while React Hook Form rarely does."
      />
      <FormComparison />
    </main>
  );
}

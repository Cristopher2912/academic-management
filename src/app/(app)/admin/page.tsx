import type { Metadata } from "next";
import { PanelAdmin } from "@/components/app/admin/PanelAdmin";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Administración" };

export default function AdminPage() {
  return (
    <main id="contenido" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <EncabezadoPagina
        titulo="Administración"
        extra={
        <p className="rounded-full border border-brand-300 bg-brand-50 px-3 py-1 text-xs text-brand-900 dark:border-brand-700 dark:bg-slate-800 dark:text-brand-100">
          <strong>CSR</strong> · los datos se piden desde el navegador
        </p>
        }
      />
      <PanelAdmin />
    </main>
  );
}

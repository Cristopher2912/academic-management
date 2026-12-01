import type { Metadata } from "next";
import { FormularioAsistencia } from "@/components/forms/FormularioAsistencia";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Asistencia" };

export default function AsistenciaPage() {
  return (
    <main id="contenido" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <EncabezadoPagina titulo="Asistencia" descripcion="Marca la asistencia de la clase y guárdala en un solo paso." />
      <FormularioAsistencia />
    </main>
  );
}

import type { Metadata } from "next";
import { GestionNotas } from "@/components/forms/GestionNotas";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Registrar notas" };

export default function NotasDocentePage() {
  return (
    <main id="contenido" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
      <EncabezadoPagina titulo="Notas de mis materias" descripcion="Elige una materia, registra notas y revisa las ya publicadas. El estudiante recibe un aviso al instante." />
      <GestionNotas />
    </main>
  );
}

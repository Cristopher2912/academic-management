import type { Metadata } from "next";
import { Comparacion } from "./Comparacion";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Demo: Formik vs React Hook Form" };

export default function DemoFormikPage() {
  return (
    <main id="contenido" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <EncabezadoPagina
        titulo="Formik vs React Hook Form"
        descripcion="El mismo formulario con las dos librerías. Escribe en ambos y compara el contador de renders: Formik se vuelve a dibujar en cada tecla y React Hook Form casi nunca."
      />
      <Comparacion />
    </main>
  );
}

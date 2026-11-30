import type { Metadata } from "next";
import { DemoChakraCliente } from "./Cargador";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Demo: Chakra UI" };

export default function DemoChakraPage() {
  return (
    <main id="contenido" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <EncabezadoPagina titulo="Demostración de Chakra UI" descripcion="Componentes accesibles listos para usar: campo con validación y diálogo de confirmación." />
      <DemoChakraCliente />
      <section className="grid gap-4 text-sm md:grid-cols-2">
        <div>
          <h2 className="font-semibold">Ventajas</h2>
          <ul className="list-disc pl-5">
            <li>Accesible por defecto (Ark UI + Zag.js).</li>
            <li>Style props rápidas: <code>p=&#123;&#123; base: 4, md: 8 &#125;&#125;</code>.</li>
            <li>Tokens y tokens semánticos para temas.</li>
          </ul>
        </div>
        <div>
          <h2 className="font-semibold">Limitaciones</h2>
          <ul className="list-disc pl-5">
            <li>Estilos en tiempo de ejecución (Emotion): más JavaScript.</li>
            <li>Ecosistema más pequeño que MUI.</li>
            <li>La migración de v2 a v3 cambió casi toda la API.</li>
          </ul>
        </div>
      </section>
    </main>
  );
}

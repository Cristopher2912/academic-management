/**
 * SSR – Server-Side Rendering – Cristopher Alquinga
 * Se ejecuta en el servidor en CADA petición porque depende de la sesión (cookies).
 * Además se hace PREFETCH con TanStack Query: los datos viajan dentro del HTML (dehydrate) y el
 * navegador los reutiliza (HydrationBoundary) sin volver a pedirlos. Luego TanStack Query los mantiene frescos.
 * (En Pages Router el equivalente es getServerSideProps.)
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { obtenerUsuario } from "@/server/authz";
import { clavesNotasEstudiante, notasDeEstudiante } from "@/server/services/notas-estudiante";
import { EtiquetaRender } from "@/components/app/EtiquetaRender";
import { TablaNotasEstudiante } from "@/components/app/TablaNotasEstudiante";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Mis notas" };
export const dynamic = "force-dynamic"; // nunca se cachea: son datos privados

const PERIODO_ACTUAL = "2026-2";

export default async function MisNotasPage() {
  const usuario = await obtenerUsuario();
  if (!usuario || usuario.rol !== "ESTUDIANTE") redirect("/dashboard?denegado=1");

  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({
    queryKey: clavesNotasEstudiante(usuario.id, PERIODO_ACTUAL),
    queryFn: () => notasDeEstudiante(usuario.id, PERIODO_ACTUAL),
  });

  return (
    <main id="contenido" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6">
      <EncabezadoPagina
        titulo="Mis notas"
        extra={<EtiquetaRender estrategia="SSR" detalle="HTML generado en el servidor para tu sesión" />}
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <TablaNotasEstudiante estudianteId={usuario.id} />
      </HydrationBoundary>
    </main>
  );
}

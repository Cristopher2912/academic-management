/**
 * ISR – Incremental Static Regeneration – Cristopher Alquinga
 * - Se genera estática en el build.
 * - revalidate = 60: si pasaron 60 s, la siguiente visita recibe la versión guardada y Next.js
 *   regenera la página en segundo plano (stale-while-revalidate).
 * - Bajo demanda: cuando el admin publica un anuncio, POST /api/anuncios llama a
 *   revalidateTag("anuncios") y revalidatePath("/anuncios") → la próxima visita ya trae el nuevo.
 * Evidencia: la etiqueta muestra la hora de generación; cambia solo al regenerarse.
 */
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { EtiquetaRender } from "@/components/app/EtiquetaRender";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Anuncios" };
export const revalidate = 60;

// La consulta se guarda en la caché de datos con la etiqueta "anuncios".
const obtenerAnuncios = unstable_cache(
  () => db.anuncio.findMany({ orderBy: { publicadoEn: "desc" }, take: 20 }),
  ["anuncios-publicos"],
  { tags: ["anuncios"], revalidate: 60 },
);

export default async function AnunciosPage() {
  const anuncios = await obtenerAnuncios();
  return (
    <main id="contenido" className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <EncabezadoPagina
        titulo="Anuncios institucionales"
        respaldo="/"
        extra={<EtiquetaRender estrategia="ISR" detalle="se regenera cada 60 s o al publicar" />}
      />
      <ul className="flex flex-col gap-4">
        {anuncios.map((a) => (
          <li key={a.id} className="rounded-card border border-border bg-surface p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold">{a.titulo}</h2>
            <p className="text-xs text-muted dark:text-slate-400">
              {new Date(a.publicadoEn).toLocaleDateString("es-EC", { dateStyle: "long", timeZone: "America/Guayaquil" })}
            </p>
            <p className="mt-2">{a.contenido}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

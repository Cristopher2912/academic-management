/**
 * SSG – Static Site Generation – Cristopher Alquinga
 * Esta página se genera UNA VEZ durante `next build` y se sirve como HTML estático desde la CDN.
 * No usa cookies ni datos de la petición, por eso Next.js la puede pre-renderizar.
 * Se actualiza solo con un nuevo build (por ejemplo, un nuevo despliegue).
 */
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { EtiquetaRender } from "@/components/app/EtiquetaRender";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Carreras" };
export const dynamic = "force-static"; // obliga a que sea estática (falla el build si usara datos dinámicos)

export default async function CarrerasPage() {
  const carreras = await db.carrera.findMany({ orderBy: { nombre: "asc" }, include: { _count: { select: { materias: true } } } });

  return (
    <main id="contenido" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10">
      <EncabezadoPagina
        titulo="Oferta académica"
        respaldo="/"
        extra={<EtiquetaRender estrategia="SSG" detalle="HTML creado durante el build" />}
      />
      <ul className="grid gap-4 md:grid-cols-2">
        {carreras.map((c) => (
          <li key={c.id}>
            <Link href={`/carreras/${c.slug}`} className="block h-full rounded-card border border-border bg-surface p-5 hover:border-brand-500 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold text-brand-700 dark:text-brand-100">{c.nombre}</h2>
              <p className="mt-1 text-sm text-muted dark:text-slate-400">{c.duracionSemestres} semestres · {c.modalidad}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

/**
 * SSG de rutas dinámicas – generateStaticParams lista en el build qué páginas crear:
 * /carreras/sistemas-de-informacion, /carreras/computacion, ...
 * (En Pages Router el equivalente es getStaticPaths + getStaticProps.)
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { EtiquetaRender } from "@/components/app/EtiquetaRender";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const dynamicParams = false; // un slug que no se generó en el build → 404

export async function generateStaticParams() {
  const carreras = await db.carrera.findMany({ select: { slug: true } });
  return carreras.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const carrera = await db.carrera.findUnique({ where: { slug: (await params).slug }, select: { nombre: true } });
  return { title: carrera?.nombre ?? "Carrera" };
}

export default async function CarreraPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const carrera = await db.carrera.findUnique({
    where: { slug },
    include: { materias: { select: { codigo: true, nombre: true, creditos: true, semestre: true }, orderBy: { codigo: "asc" } } },
  });
  if (!carrera) notFound();

  return (
    <main id="contenido" className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <EncabezadoPagina
        titulo={carrera.nombre}
        respaldo="/carreras"
        extra={<EtiquetaRender estrategia="SSG" detalle={`ruta /carreras/${slug} generada en el build`} />}
      />
      <p>{carrera.descripcion}</p>
      <p className="text-sm text-muted dark:text-slate-400">{carrera.duracionSemestres} semestres · Modalidad {carrera.modalidad}</p>
      {carrera.materias.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Materias de 7.º semestre</h2>
          <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {carrera.materias.map((m) => (
              <li key={m.codigo} className="flex justify-between px-4 py-3 text-sm">
                <span>{m.codigo} · {m.nombre}</span>
                <span className="text-muted">{m.creditos} créditos</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

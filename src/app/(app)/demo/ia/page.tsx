import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { obtenerUsuario } from "@/server/authz";
import { resumenDeEstudiante } from "@/server/ia";
import { Card, CardTitulo } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { GeneradorIA } from "./GeneradorIA";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Demo: interfaz asistida por IA" };

export default async function DemoIAPage({ searchParams }: { searchParams: Promise<{ estudianteId?: string }> }) {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/login?callbackUrl=/demo/ia");

  // El estudiante solo se ve a sí mismo; docentes y admin eligen un estudiante.
  const estudiantes =
    usuario.rol === "ESTUDIANTE"
      ? []
      : await db.user.findMany({
          where: { rol: "ESTUDIANTE", ...(usuario.rol === "DOCENTE" && { matriculas: { some: { materia: { docenteId: usuario.id } } } }) },
          select: { id: true, nombre: true },
          orderBy: { nombre: "asc" },
        });
  const { estudianteId: pedido } = await searchParams;
  const estudianteId = usuario.rol === "ESTUDIANTE" ? usuario.id : (estudiantes.find((e) => e.id === pedido) ?? estudiantes[0])?.id;
  const resumen = estudianteId ? await resumenDeEstudiante(estudianteId) : null;

  return (
    <main id="contenido" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <EncabezadoPagina titulo="Asistente de rendimiento" descripcion="Analiza notas y asistencia y propone un comentario con fortalezas, alertas y recomendaciones." />

      {estudiantes.length > 0 && (
        <form className="flex flex-col gap-2 md:flex-row md:items-end">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Estudiante
            <select name="estudianteId" defaultValue={estudianteId} className="min-h-touch rounded-control border border-border bg-surface px-3 dark:border-slate-700 dark:bg-slate-900">
              {estudiantes.map((e) => (
                <option key={e.id} value={e.id}>{e.nombre}</option>
              ))}
            </select>
          </label>
          <button className="min-h-touch rounded-control border border-border px-4 dark:border-slate-700">Ver</button>
        </form>
      )}

      {resumen && estudianteId && (
        <Card className="flex flex-col gap-4">
          <CardTitulo>
            Promedio {resumen.promedioGeneral.toFixed(2)} · Asistencia {resumen.asistenciaGeneral}%
          </CardTitulo>
          <Table
            titulo="Resumen por materia"
            columnas={[
              { clave: "m", titulo: "Materia", render: (f) => f.materia },
              { clave: "p1", titulo: "Parcial 1", render: (f) => f.parcial1?.toFixed(2) ?? "—" },
              { clave: "p2", titulo: "Parcial 2", render: (f) => f.parcial2?.toFixed(2) ?? "—" },
              { clave: "fi", titulo: "Final", render: (f) => f.final?.toFixed(2) ?? "pendiente" },
              { clave: "p", titulo: "Promedio", render: (f) => f.promedio.toFixed(2) },
              { clave: "a", titulo: "Asistencia", render: (f) => `${f.asistencia}%` },
            ]}
            filas={resumen.materias}
            claveFila={(f) => f.materia}
          />
          <GeneradorIA estudianteId={estudianteId} />
        </Card>
      )}

      <details className="rounded-card border border-border bg-surface p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
        <summary className="cursor-pointer font-semibold">¿Cómo funciona y qué límites tiene?</summary>
        <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-muted dark:text-slate-400">
          <li>Con una clave de Gemini (<code>AI_API_KEY</code>), la IA redacta el análisis; sin ella, lo calcula un motor de reglas con los mismos datos.</li>
          <li>Solo se envían materias, notas y porcentajes: nunca nombre, correo ni identificadores.</li>
          <li>La respuesta de la IA se valida antes de mostrarse; si falla o tarda más de 10 s, se usan las reglas.</li>
          <li>Es una sugerencia: no decide ni modifica notas, y no se guarda.</li>
          <li>Supone que la nota de la materia es el promedio de los 3 parciales y que se aprueba con 7.</li>
        </ul>
      </details>
    </main>
  );
}

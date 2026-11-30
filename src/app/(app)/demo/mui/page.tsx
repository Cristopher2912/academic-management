import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { obtenerUsuario } from "@/server/authz";
import { DemoMuiCliente } from "./Cargador";
import { EncabezadoPagina } from "@/components/ui/BotonVolver";

export const metadata: Metadata = { title: "Demo: Material UI" };

// Server Component: calcula el reporte con datos reales y solo envía los totales al navegador.
export default async function DemoMuiPage() {
  const usuario = await obtenerUsuario();
  if (!usuario || usuario.rol === "ESTUDIANTE") redirect("/login");

  const materias = await db.materia.findMany({
    where: usuario.rol === "DOCENTE" ? { docenteId: usuario.id } : {},
    include: {
      docente: { select: { nombre: true } },
      matriculas: { select: { notas: { select: { valor: true } }, asistencias: { select: { estado: true } } } },
    },
    orderBy: { codigo: "asc" },
  });

  const filas = materias.map((m) => {
    const notas = m.matriculas.flatMap((x) => x.notas.map((n) => Number(n.valor)));
    const asist = m.matriculas.flatMap((x) => x.asistencias);
    return {
      codigo: m.codigo,
      materia: m.nombre,
      docente: m.docente.nombre,
      estudiantes: m.matriculas.length,
      promedio: notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : 0,
      asistencia: asist.length ? Math.round((asist.filter((a) => a.estado !== "AUSENTE").length / asist.length) * 100) : 0,
    };
  });

  return (
    <main id="contenido" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <EncabezadoPagina titulo="Reportes con Material UI" descripcion="Rendimiento y asistencia por materia con datos reales, en un tema personalizado con el color institucional." />
      <DemoMuiCliente filas={filas} />
      <p className="text-sm text-muted dark:text-slate-400">
        Personalización evaluada: paleta institucional, bordes, tipografía, modo oscuro propio de MUI y override de
        <code> MuiTableCell</code>. Ventaja: catálogo enorme y maduro. Limitación: el aspecto Material es muy reconocible y
        sus estilos se calculan en tiempo de ejecución (Emotion).
      </p>
    </main>
  );
}

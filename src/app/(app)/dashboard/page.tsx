/**
 * Dashboard – Cristopher Alquinga (RF-06)
 * SSR: los indicadores se calculan en el servidor en cada petición (dependen del usuario).
 * CSR: la "Actividad reciente" es un Client Component que consulta la API desde el navegador.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { obtenerUsuario } from "@/server/authz";
import { indicadores } from "@/server/services/dashboard";
import { Card, CardTitulo, Indicador } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Feedback";
import { ActividadReciente } from "@/components/app/ActividadReciente";
import { EtiquetaRender } from "@/components/app/EtiquetaRender";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denegado?: string }> }) {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/login");
  const { denegado } = await searchParams;
  const datos = await indicadores(usuario);

  return (
    <main id="contenido" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
        <h1 className="text-2xl font-bold">Hola, {usuario.nombre.split(" ")[0]}</h1>
        <EtiquetaRender estrategia="SSR" detalle="indicadores calculados en el servidor en esta petición" />
      </div>

      {denegado && <Alert tono="aviso">No tienes permiso para abrir esa sección.</Alert>}

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Indicador etiqueta="Promedio general" valor={datos.promedioGeneral.toFixed(2)} detalle="sobre 10" />
        <Indicador etiqueta="Asistencia" valor={`${datos.asistencia}%`} detalle="presente o atraso" />
        <Indicador etiqueta="Materias" valor={String(datos.materias)} />
        {usuario.rol === "ESTUDIANTE" ? (
          <Indicador etiqueta="Notas registradas" valor={String(datos.notasRegistradas)} />
        ) : (
          <Indicador etiqueta="Estudiantes" valor={String(datos.estudiantes)} />
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Card className="flex flex-col gap-4">
          <CardTitulo>Promedio por materia</CardTitulo>
          {/* Gráfico de barras con HTML/CSS: cada barra incluye su valor en texto (accesible). */}
          <ul className="flex flex-col gap-3">
            {datos.porMateria.map((m) => (
              <li key={m.codigo} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{m.codigo} · {m.nombre}</span>
                  <span className="font-semibold">{m.promedio.toFixed(2)}</span>
                </div>
                <div className="h-3 rounded-full bg-brand-50 dark:bg-slate-800" aria-hidden>
                  <div
                    className={m.promedio >= 7 ? "h-3 rounded-full bg-brand-700 dark:bg-brand-300" : "h-3 rounded-full bg-warning"}
                    style={{ width: `${(m.promedio / 10) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <ActividadReciente />
      </div>
    </main>
  );
}

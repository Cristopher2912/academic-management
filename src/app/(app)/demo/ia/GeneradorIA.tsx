"use client";
import { useActionState } from "react";
import { pedirAnalisis, type EstadoIA } from "./actions";
import { Button } from "@/components/ui/Button";
import { Alert, Badge } from "@/components/ui/Feedback";

const secciones = [
  { clave: "fortalezas", titulo: "Fortalezas", icono: "✓", color: "text-success dark:text-green-300" },
  { clave: "alertas", titulo: "Alertas", icono: "!", color: "text-warning dark:text-amber-300" },
  { clave: "recomendaciones", titulo: "Recomendaciones", icono: "→", color: "text-brand-700 dark:text-brand-100" },
] as const;

export function GeneradorIA({ estudianteId }: { estudianteId: string }) {
  const [estado, accion, generando] = useActionState<EstadoIA, FormData>(pedirAnalisis, {});
  const a = estado.analisis;

  return (
    <div className="flex flex-col gap-4">
      <form action={accion}>
        <input type="hidden" name="estudianteId" value={estudianteId} />
        <Button type="submit" cargando={generando}>
          {generando ? "Analizando..." : a ? "Volver a analizar" : "Analizar rendimiento"}
        </Button>
      </form>

      {estado.error && <Alert tono="error">{estado.error}</Alert>}

      {a && (
        <article aria-live="polite" className="flex animate-aparecer flex-col gap-4 rounded-card border border-brand-300 bg-brand-50 p-4 md:p-6 dark:border-brand-700 dark:bg-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Análisis de rendimiento</h2>
            <Badge tono={estado.fuente === "ia" ? "info" : "aviso"}>
              {estado.fuente === "ia" ? "✦ Redactado con IA (Gemini)" : "Calculado con reglas"}
            </Badge>
          </div>
          <p className="leading-relaxed">{a.resumen}</p>

          <div className="grid gap-4 md:grid-cols-3">
            {secciones.map((s) =>
              a[s.clave].length ? (
                <section key={s.clave} className="rounded-control bg-surface p-4 dark:bg-slate-900">
                  <h3 className={`mb-2 flex items-center gap-2 font-semibold ${s.color}`}>
                    <span aria-hidden>{s.icono}</span>
                    {s.titulo}
                  </h3>
                  <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm">
                    {a[s.clave].map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </section>
              ) : null,
            )}
          </div>
          <p className="text-xs text-muted dark:text-slate-400">
            Sugerencia orientativa: no reemplaza la evaluación del docente.
          </p>
        </article>
      )}
    </div>
  );
}

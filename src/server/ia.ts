/**
 * Asistente de rendimiento académico – Milisen Narváez
 *
 * Produce un análisis con 4 secciones: resumen, fortalezas, alertas y recomendaciones.
 * - Con AI_API_KEY: lo redacta Gemini desde el SERVIDOR (la clave nunca llega al navegador),
 *   pidiendo una respuesta JSON que se valida con Zod antes de mostrarla.
 * - Sin clave, o si la IA falla o tarda más de 10 s: lo calcula un motor de reglas con los datos reales.
 * - Privacidad: a la IA solo se envían nombres de materias, notas y porcentajes; nunca nombre, correo ni ids.
 * - Supuesto del cálculo: la nota final de la materia es el promedio de Parcial 1, Parcial 2 y Final,
 *   y se aprueba con 7/10 (ajustable en NOTA_APROBAR).
 */
import { z } from "zod";
import { db } from "@/lib/db";

const NOTA_APROBAR = 7;

export type ResumenMateria = {
  materia: string;
  parcial1: number | null;
  parcial2: number | null;
  final: number | null;
  promedio: number;
  asistencia: number;
  ausencias: number;
};

export type ResumenAcademico = {
  materias: ResumenMateria[];
  promedioGeneral: number;
  asistenciaGeneral: number;
};

export type Analisis = {
  resumen: string;
  fortalezas: string[];
  alertas: string[];
  recomendaciones: string[];
};

const promedio = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const f2 = (n: number) => n.toFixed(2);

export async function resumenDeEstudiante(estudianteId: string): Promise<ResumenAcademico> {
  const matriculas = await db.matricula.findMany({
    where: { estudianteId },
    include: {
      materia: { select: { nombre: true } },
      notas: { select: { tipo: true, valor: true } },
      asistencias: { select: { estado: true } },
    },
    orderBy: { materia: { codigo: "asc" } },
  });

  const materias = matriculas.map((m) => {
    const nota = (tipo: string) => {
      const n = m.notas.find((x) => x.tipo === tipo);
      return n ? Number(n.valor) : null;
    };
    const valores = m.notas.map((n) => Number(n.valor));
    const ausencias = m.asistencias.filter((a) => a.estado === "AUSENTE").length;
    return {
      materia: m.materia.nombre,
      parcial1: nota("PARCIAL1"),
      parcial2: nota("PARCIAL2"),
      final: nota("FINAL"),
      promedio: promedio(valores),
      asistencia: m.asistencias.length ? Math.round(((m.asistencias.length - ausencias) / m.asistencias.length) * 100) : 100,
      ausencias,
    };
  });

  return {
    materias,
    promedioGeneral: promedio(materias.map((m) => m.promedio)),
    asistenciaGeneral: Math.round(promedio(materias.map((m) => m.asistencia))),
  };
}

/** Nota mínima en el Final para aprobar, si aún no hay nota final. */
function notaNecesariaEnFinal(m: ResumenMateria): number | null {
  if (m.final !== null || m.parcial1 === null || m.parcial2 === null) return null;
  return NOTA_APROBAR * 3 - m.parcial1 - m.parcial2;
}

/** Motor de reglas: análisis completo sin IA. */
export function analisisPorReglas(r: ResumenAcademico): Analisis {
  const aprobadas = r.materias.filter((m) => m.promedio >= NOTA_APROBAR);
  const nivel =
    r.promedioGeneral >= 9 ? "excelente" : r.promedioGeneral >= 8 ? "muy bueno" : r.promedioGeneral >= NOTA_APROBAR ? "bueno" : "en riesgo";

  const resumen =
    `Tu promedio general es ${f2(r.promedioGeneral)}/10, un rendimiento ${nivel}. ` +
    `Vas aprobando ${aprobadas.length} de ${r.materias.length} materias y tu asistencia promedio es ${r.asistenciaGeneral}%.`;

  const fortalezas: string[] = [];
  const alertas: string[] = [];
  const recomendaciones: string[] = [];

  const ordenadas = [...r.materias].sort((a, b) => b.promedio - a.promedio);
  const mejor = ordenadas[0];
  if (mejor) fortalezas.push(`Tu mejor materia es ${mejor.materia}, con promedio ${f2(mejor.promedio)}.`);

  for (const m of r.materias) {
    const tendencia = m.parcial1 !== null && m.parcial2 !== null ? m.parcial2 - m.parcial1 : 0;

    if (m !== mejor && m.promedio >= 8.5) fortalezas.push(`Muy buen nivel en ${m.materia} (${f2(m.promedio)}).`);
    if (tendencia >= 0.5) {
      fortalezas.push(`Mejoraste en ${m.materia}: subiste de ${f2(m.parcial1!)} a ${f2(m.parcial2!)} entre parciales.`);
    }

    if (m.promedio < NOTA_APROBAR) {
      alertas.push(`${m.materia} está por debajo de ${NOTA_APROBAR} (promedio ${f2(m.promedio)}).`);
      const necesaria = notaNecesariaEnFinal(m);
      if (necesaria !== null && necesaria <= 10) {
        recomendaciones.push(`Para aprobar ${m.materia} necesitas al menos ${f2(Math.max(0, necesaria))} en el examen final.`);
      } else if (necesaria !== null) {
        recomendaciones.push(`En ${m.materia} el examen final no alcanza por sí solo: conversa con tu docente sobre opciones de recuperación.`);
      }
    }
    if (tendencia <= -0.75) {
      alertas.push(`Bajaste en ${m.materia}: de ${f2(m.parcial1!)} a ${f2(m.parcial2!)} entre parciales.`);
      recomendaciones.push(`Repasa los temas del segundo parcial de ${m.materia} y revisa con tu docente en qué fallaste.`);
    }
    if (m.asistencia < 80) {
      alertas.push(`Asistencia baja en ${m.materia}: ${m.asistencia}% (${m.ausencias} faltas).`);
      recomendaciones.push(`Prioriza asistir a ${m.materia}; las faltas suelen reflejarse en las notas.`);
    }
  }

  if (r.asistenciaGeneral >= 90) fortalezas.push(`Tu asistencia es constante (${r.asistenciaGeneral}%).`);

  if (alertas.length === 0) {
    recomendaciones.push("Mantén tu ritmo de estudio y prepara el examen final con anticipación.");
    if (r.promedioGeneral >= 8.5) recomendaciones.push("Con tu nivel podrías apoyar a compañeros como tutor par.");
  } else {
    recomendaciones.push("Organiza un horario semanal que dé más tiempo a las materias en alerta.");
    recomendaciones.push("Aprovecha las tutorías y las horas de consulta de tus docentes.");
  }

  return { resumen, fortalezas, alertas, recomendaciones };
}

const analisisSchema = z.object({
  resumen: z.string().min(10).max(600),
  fortalezas: z.array(z.string().max(300)).max(6),
  alertas: z.array(z.string().max(300)).max(6),
  recomendaciones: z.array(z.string().max(300)).min(1).max(6),
});

export async function generarAnalisis(r: ResumenAcademico): Promise<Analisis & { fuente: "ia" | "reglas" }> {
  const clave = process.env.AI_API_KEY;
  if (!clave) return { ...analisisPorReglas(r), fuente: "reglas" };

  const modelo = process.env.AI_MODEL ?? "gemini-2.5-flash";
  const nota = (n: number | null) => (n === null ? "sin nota" : f2(n));
  const datos = r.materias
    .map(
      (m) =>
        `- ${m.materia}: Parcial 1 ${nota(m.parcial1)}, Parcial 2 ${nota(m.parcial2)}, Final ${nota(m.final)}, ` +
        `promedio ${f2(m.promedio)}, asistencia ${m.asistencia}% (${m.ausencias} faltas)`,
    )
    .join("\n");

  const prompt = `Eres un tutor académico universitario en Ecuador. Analiza los datos ANÓNIMOS de un estudiante.
Reglas: la nota de la materia es el promedio de Parcial 1, Parcial 2 y Final; se aprueba con ${NOTA_APROBAR}/10.
Escribe en español, en segunda persona (tú), con tono amable, concreto y sin inventar datos.
Si falta el Final y una materia está bajo ${NOTA_APROBAR}, calcula la nota mínima necesaria en el Final.
Responde SOLO con JSON con esta forma:
{"resumen": "2 o 3 frases", "fortalezas": ["..."], "alertas": ["..."], "recomendaciones": ["acciones concretas"]}
Máximo 5 elementos por lista.

Promedio general: ${f2(r.promedioGeneral)}. Asistencia general: ${r.asistenciaGeneral}%.
${datos}`;

  try {
    const respuesta = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": clave },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!respuesta.ok) throw new Error(`IA respondió ${respuesta.status}`);
    const json = await respuesta.json();
    const texto: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!texto) throw new Error("IA sin texto");
    // Nunca se confía en la salida de la IA sin validarla (forma y longitud).
    return { ...analisisSchema.parse(JSON.parse(texto)), fuente: "ia" };
  } catch (error) {
    console.warn("[ia] se usa el motor de reglas:", (error as Error).message);
    return { ...analisisPorReglas(r), fuente: "reglas" };
  }
}

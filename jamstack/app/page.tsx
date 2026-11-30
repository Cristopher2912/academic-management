/**
 * J-A-M: JavaScript + APIs + Markup pregenerado.
 * - Markup: esta página se construye en el BUILD consultando la API pública del sistema.
 * - APIs: la fuente de datos es GET /api/public/materias (otro proyecto, otro servidor).
 * - JavaScript: <Disponibilidad /> vuelve a consultar la API desde el navegador para datos al día.
 */
import { Disponibilidad } from "./Disponibilidad";

type Materia = { codigo: string; nombre: string; creditos: number; semestre: number; docente: { nombre: string }; carrera: { nombre: string } | null };

const API = process.env.API_URL ?? "http://localhost:3000";

export default async function Catalogo() {
  const respuesta = await fetch(`${API}/api/public/materias`, { cache: "force-cache" });
  const { datos, generadoEn } = (await respuesta.json()) as { datos: Materia[]; generadoEn: string };

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "2rem 1rem" }}>
      <h1 style={{ color: "#114068" }}>Catálogo de materias</h1>
      <p style={{ fontSize: 14 }}>
        <strong>Jamstack</strong> · HTML pregenerado en el build ({new Date(generadoEn).toLocaleString("es-EC")}) y servido como
        archivo estático desde una CDN.
      </p>
      <Disponibilidad api={API} total={datos.length} />
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
        {datos.map((m) => (
          <li key={m.codigo} style={{ background: "#fff", border: "1px solid #d6e0e8", borderRadius: 12, padding: 16 }}>
            <strong>{m.codigo}</strong> · {m.nombre}
            <div style={{ fontSize: 13, color: "#52606d", marginTop: 4 }}>
              {m.creditos} créditos · semestre {m.semestre} · {m.docente.nombre}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

/** Jamstack: Build static markup using GET /api/public/courses. Availability fetches current data in the browser after the page loads. */
import { Availability } from "./Availability";

type Course = { code: string; name: string; credits: number; semester: number; teacher: { name: string }; degreeProgram: { name: string } | null };

const API = process.env.API_URL ?? "http://localhost:3000";

export default async function Catalog() {
  const response = await fetch(`${API}/api/public/courses`, { cache: "force-cache" });
  const { data, generatedAt } = (await response.json()) as { data: Course[]; generatedAt: string };

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "2rem 1rem" }}>
      <h1 style={{ color: "#114068" }}>Course catalog</h1>
      <p style={{ fontSize: 14 }}>
        <strong>Jamstack</strong> · HTML generated at build time ({new Date(generatedAt).toLocaleString("en-US")}) and served as
        a static file from a CDN.
      </p>
      <Availability api={API} total={data.length} />
      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
        {data.map((m) => (
          <li key={m.code} style={{ background: "#fff", border: "1px solid #d6e0e8", borderRadius: 12, padding: 16 }}>
            <strong>{m.code}</strong> · {m.name}
            <div style={{ fontSize: 13, color: "#52606d", marginTop: 4 }}>
              {m.credits} credits · semester {m.semester} · {m.teacher.name}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

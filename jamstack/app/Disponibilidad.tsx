"use client";
// La parte "J" de Jamstack: JavaScript en el navegador que llama a la API para datos actuales.
import { useEffect, useState } from "react";

export function Disponibilidad({ api, total }: { api: string; total: number }) {
  const [actual, setActual] = useState<number | null>(null);

  useEffect(() => {
    fetch(`${api}/api/public/materias`)
      .then((r) => r.json())
      .then((d: { datos: unknown[] }) => setActual(d.datos.length))
      .catch(() => setActual(null));
  }, [api]);

  return (
    <p style={{ background: "#dceaf3", borderRadius: 8, padding: "8px 12px", fontSize: 14 }}>
      Materias en el build: {total} · Consulta en vivo desde el navegador: {actual ?? "consultando..."}
    </p>
  );
}

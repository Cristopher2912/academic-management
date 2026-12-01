"use client";
// CSR: este bloque se pide desde el NAVEGADOR con TanStack Query (se ve en la pestaña Network).
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useUI } from "@/stores/ui-store";
import { Card, CardTitulo } from "@/components/ui/Card";
import { Alert, Badge, CargandoTabla } from "@/components/ui/Feedback";

type Nota = { id: string; tipo: string; valor: number; estudiante: { nombre: string }; materia: { codigo: string }; actualizadaEn: string };

export function ActividadReciente() {
  const periodo = useUI((s) => s.periodo);
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["notas", "recientes", periodo],
    queryFn: () => api<{ datos: Nota[] }>(`/api/notas?periodo=${periodo}&pageSize=5`),
  });

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <CardTitulo>Actividad reciente</CardTitulo>
        <Badge>CSR</Badge>
      </div>
      {isPending && <CargandoTabla filas={3} />}
      {error && (
        <Alert tono="error">
          {error.message}{" "}
          <button className="underline" onClick={() => refetch()}>Reintentar</button>
        </Alert>
      )}
      {data && (
        <ul className="flex flex-col divide-y divide-border text-sm dark:divide-slate-800">
          {data.datos.map((n) => (
            <li key={n.id} className="flex justify-between gap-2 py-2">
              <span>
                {n.materia.codigo} · {n.tipo.replace("PARCIAL", "P")} · {n.estudiante.nombre}
              </span>
              <span className="font-semibold">{n.valor.toFixed(2)}</span>
            </li>
          ))}
          {data.datos.length === 0 && <li className="py-2 text-muted">Sin notas en {periodo}.</li>}
        </ul>
      )}
    </Card>
  );
}

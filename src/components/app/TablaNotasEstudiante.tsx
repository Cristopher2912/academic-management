"use client";
// Recibe los datos precargados en el servidor (misma queryKey) y los mantiene sincronizados.
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useUI } from "@/stores/ui-store";
import { Table } from "@/components/ui/Table";
import { Alert, Badge, CargandoTabla } from "@/components/ui/Feedback";

type Nota = { id: string; tipo: string; valor: number; materia: { codigo: string; nombre: string } };

const nombreTipo: Record<string, string> = { PARCIAL1: "Parcial 1", PARCIAL2: "Parcial 2", FINAL: "Final" };

export function TablaNotasEstudiante({ estudianteId }: { estudianteId: string }) {
  const periodo = useUI((s) => s.periodo);
  const { data, isPending, error } = useQuery({
    queryKey: ["notas", "estudiante", estudianteId, periodo],
    queryFn: () => api<{ datos: Nota[] }>(`/api/notas?estudianteId=${estudianteId}&periodo=${periodo}&pageSize=50`),
  });

  if (isPending) return <CargandoTabla />;
  if (error) return <Alert tono="error">{error.message}</Alert>;

  const promedio = data.datos.length ? data.datos.reduce((a, n) => a + n.valor, 0) / data.datos.length : 0;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">
        Periodo <strong>{periodo}</strong> · Promedio <strong>{promedio.toFixed(2)}</strong>
      </p>
      <Table
        titulo={`Notas del periodo ${periodo}`}
        columnas={[
          { clave: "materia", titulo: "Materia", render: (n) => `${n.materia.codigo} · ${n.materia.nombre}` },
          { clave: "tipo", titulo: "Evaluación", render: (n) => nombreTipo[n.tipo] },
          {
            clave: "valor",
            titulo: "Nota",
            className: "text-right",
            render: (n) => <Badge tono={n.valor >= 7 ? "exito" : "aviso"}>{n.valor.toFixed(2)} {n.valor >= 7 ? "✓" : "!"}</Badge>,
          },
        ]}
        filas={data.datos}
        claveFila={(n) => n.id}
        vacio={`No tienes notas en el periodo ${periodo}.`}
      />
    </div>
  );
}

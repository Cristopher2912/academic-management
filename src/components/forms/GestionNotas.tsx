"use client";
// Pantalla del docente: elige materia, registra notas y ve las ya registradas.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useUI } from "@/stores/ui-store";
import { Card, CardTitulo } from "@/components/ui/Card";
import { Badge, CargandoTabla, Alert } from "@/components/ui/Feedback";
import { Table, type Columna } from "@/components/ui/Table";
import { SelectorMateria } from "./SelectorMateria";
import { FormularioNota } from "./FormularioNota";

type Matricula = { id: string; estudiante: { nombre: string } };
type Nota = { id: string; tipo: string; valor: number; estudiante: { nombre: string }; actualizadaEn: string };

const columnas: Columna<Nota>[] = [
  { clave: "est", titulo: "Estudiante", render: (n) => n.estudiante.nombre },
  { clave: "tipo", titulo: "Tipo", render: (n) => n.tipo.replace("PARCIAL", "Parcial ") },
  {
    clave: "valor",
    titulo: "Nota",
    className: "text-right",
    render: (n) => <Badge tono={n.valor >= 7 ? "exito" : "aviso"}>{n.valor.toFixed(2)}</Badge>,
  },
];

export function GestionNotas() {
  const [materiaId, setMateriaId] = useState("");
  const periodo = useUI((s) => s.periodo);

  const matriculas = useQuery({
    queryKey: ["matriculas", materiaId, periodo],
    queryFn: () => api<{ datos: Matricula[] }>(`/api/matriculas?materiaId=${materiaId}&periodo=${periodo}&pageSize=50`),
    enabled: materiaId !== "",
  });

  const notas = useQuery({
    queryKey: ["notas", materiaId, periodo],
    queryFn: () => api<{ datos: Nota[] }>(`/api/notas?materiaId=${materiaId}&periodo=${periodo}&pageSize=50`),
    enabled: materiaId !== "",
  });

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <CardTitulo>Registrar nota</CardTitulo>
        <SelectorMateria valor={materiaId} onCambiar={setMateriaId} />
        {matriculas.data && <FormularioNota matriculas={matriculas.data.datos} />}
      </Card>

      {materiaId && (
        <section aria-labelledby="titulo-notas" className="flex flex-col gap-3">
          <h2 id="titulo-notas" className="text-lg font-semibold">Notas registradas – periodo {periodo}</h2>
          {notas.isPending && <CargandoTabla />}
          {notas.error && <Alert tono="error">{notas.error.message}</Alert>}
          {notas.data && <Table titulo="Notas registradas" columnas={columnas} filas={notas.data.datos} claveFila={(n) => n.id} />}
        </section>
      )}
    </div>
  );
}

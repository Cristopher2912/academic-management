"use client";
import { useState } from "react";
import { useDebounce, useListado, useMutacion, enviarJson } from "@/lib/query/hooks";
import { useUI } from "@/stores/ui-store";
import { Table, Paginacion } from "@/components/ui/Table";
import { Alert, CargandoTabla } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Busqueda, Filtro } from "./Barra";

type Matricula = { id: string; periodo: string; estudiante: { nombre: string; email: string }; materia: { codigo: string; nombre: string } };
type Opcion = { id: string; nombre: string; codigo?: string };

export function TabMatriculas() {
  const periodo = useUI((s) => s.periodo); // estado global: el periodo elegido en la cabecera
  // Cada periodo empieza en página 1 y sin los filtros del periodo anterior.
  return <ListadoMatriculas key={periodo} periodo={periodo} />;
}

function ListadoMatriculas({ periodo }: { periodo: string }) {
  const [q, setQ] = useState("");
  const [materiaId, setMateriaId] = useState("");
  const [page, setPage] = useState(1);
  const [creando, setCreando] = useState(false);

  const materias = useListado<Opcion>("materias", { pageSize: 50 });
  const { data, isPending, error } = useListado<Matricula>("matriculas", { q: useDebounce(q), materiaId, periodo, page, pageSize: 10 });
  const anular = useMutacion("matriculas", (id: string) => enviarJson(`/api/matriculas/${id}`, "DELETE"), "Matrícula anulada.", ["materias"]);

  const opcionesMateria = [{ valor: "", texto: "Todas" }, ...(materias.data?.datos ?? []).map((m) => ({ valor: m.id, texto: `${m.codigo} – ${m.nombre}` }))];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <Busqueda etiqueta="Buscar estudiante" valor={q} onCambiar={(v) => { setQ(v); setPage(1); }} />
        <Filtro etiqueta="Materia" valor={materiaId} onCambiar={(v) => { setMateriaId(v); setPage(1); }} opciones={opcionesMateria} />
        <Button onClick={() => setCreando(true)}>Matricular</Button>
      </div>
      <p className="text-sm text-muted dark:text-slate-400">Periodo: {periodo} (cámbialo en la cabecera)</p>
      {isPending && <CargandoTabla />}
      {error && <Alert tono="error">{error.message}</Alert>}
      {data && (
        <>
          <Table
            titulo="Matrículas"
            filas={data.datos}
            claveFila={(m) => m.id}
            columnas={[
              { clave: "est", titulo: "Estudiante", render: (m) => m.estudiante.nombre },
              { clave: "mat", titulo: "Materia", render: (m) => `${m.materia.codigo} – ${m.materia.nombre}` },
              { clave: "per", titulo: "Periodo", render: (m) => m.periodo },
              { clave: "acc", titulo: "Acciones", render: (m) => <Button variante="fantasma" onClick={() => anular.mutate(m.id)}>Anular</Button> },
            ]}
          />
          <Paginacion {...data.meta} onCambiar={setPage} />
        </>
      )}
      <NuevaMatricula abierto={creando} onCerrar={() => setCreando(false)} periodo={periodo} materias={opcionesMateria.slice(1)} />
    </section>
  );
}

function NuevaMatricula({ abierto, onCerrar, periodo, materias }: { abierto: boolean; onCerrar: () => void; periodo: string; materias: { valor: string; texto: string }[] }) {
  const [estudianteId, setEstudianteId] = useState("");
  const [materiaId, setMateriaId] = useState("");
  const estudiantes = useListado<Opcion>("usuarios", { rol: "ESTUDIANTE", pageSize: 50 });
  const crear = useMutacion("matriculas", (d: object) => enviarJson("/api/matriculas", "POST", d), "Estudiante matriculado.", ["materias"]);

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo={`Matricular en ${periodo}`}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          crear.mutate({ estudianteId, materiaId, periodo }, { onSuccess: onCerrar });
        }}
      >
        <Select label="Estudiante" required value={estudianteId} onChange={(e) => setEstudianteId(e.target.value)}
          opciones={[{ valor: "", texto: "Selecciona..." }, ...(estudiantes.data?.datos ?? []).map((u) => ({ valor: u.id, texto: u.nombre }))]} />
        <Select label="Materia" required value={materiaId} onChange={(e) => setMateriaId(e.target.value)} opciones={[{ valor: "", texto: "Selecciona..." }, ...materias]} />
        <Button type="submit" cargando={crear.isPending} disabled={!estudianteId || !materiaId}>Matricular</Button>
      </form>
    </Modal>
  );
}

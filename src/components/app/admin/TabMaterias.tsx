"use client";
import { useState } from "react";
import { useDebounce, useListado, useMutacion, enviarJson } from "@/lib/query/hooks";
import { ErrorApi } from "@/lib/api-client";
import { Table, Paginacion } from "@/components/ui/Table";
import { Alert, CargandoTabla } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Busqueda } from "./Barra";
import { ConfirmarEliminar } from "./ConfirmarEliminar";

type Materia = { id: string; codigo: string; nombre: string; creditos: number; docente: { nombre: string }; _count: { matriculas: number } };

export function TabMaterias() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [creando, setCreando] = useState(false);
  const [aEliminar, setAEliminar] = useState<Materia | null>(null);
  const { data, isPending, error } = useListado<Materia>("materias", { q: useDebounce(q), page, pageSize: 10 });
  const eliminar = useMutacion("materias", (id: string) => enviarJson(`/api/materias/${id}`, "DELETE"), "Materia eliminada.", ["matriculas"]);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <Busqueda etiqueta="Buscar por código o nombre" valor={q} onCambiar={(v) => { setQ(v); setPage(1); }} />
        <Button onClick={() => setCreando(true)}>Nueva materia</Button>
      </div>
      {isPending && <CargandoTabla />}
      {error && <Alert tono="error">{error.message}</Alert>}
      {data && (
        <>
          <Table
            titulo="Materias"
            filas={data.datos}
            claveFila={(m) => m.id}
            columnas={[
              { clave: "codigo", titulo: "Código", render: (m) => m.codigo },
              { clave: "nombre", titulo: "Materia", render: (m) => m.nombre },
              { clave: "docente", titulo: "Docente", render: (m) => m.docente.nombre },
              { clave: "mat", titulo: "Matriculados", className: "text-right", render: (m) => m._count.matriculas },
              { clave: "acc", titulo: "Acciones", render: (m) => <Button variante="fantasma" onClick={() => setAEliminar(m)}>Eliminar</Button> },
            ]}
          />
          <Paginacion {...data.meta} onCambiar={setPage} />
        </>
      )}
      <NuevaMateria abierto={creando} onCerrar={() => setCreando(false)} />
      <ConfirmarEliminar
        abierto={aEliminar !== null}
        texto={`¿Eliminar ${aEliminar?.codigo} – ${aEliminar?.nombre}? También se eliminan sus matrículas y notas.`}
        cargando={eliminar.isPending}
        onCancelar={() => setAEliminar(null)}
        onConfirmar={() => aEliminar && eliminar.mutate(aEliminar.id, { onSettled: () => setAEliminar(null) })}
      />
    </section>
  );
}

function NuevaMateria({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const vacio = { codigo: "", nombre: "", creditos: "3", semestre: "7", docenteId: "" };
  const [datos, setDatos] = useState(vacio);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const docentes = useListado<{ id: string; nombre: string }>("usuarios", { rol: "DOCENTE", pageSize: 50 });
  const crear = useMutacion("materias", (d: typeof vacio) => enviarJson("/api/materias", "POST", d), "Materia creada.");

  const campo = (k: keyof typeof vacio) => ({
    value: datos[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setDatos({ ...datos, [k]: e.target.value }),
    error: errores[k],
  });

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Nueva materia">
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setErrores({});
          crear.mutate(datos, {
            onSuccess: () => { setDatos(vacio); onCerrar(); },
            onError: (err) => err instanceof ErrorApi && err.campos && setErrores(Object.fromEntries(err.campos.map((c) => [c.campo, c.mensaje]))),
          });
        }}
      >
        <Input label="Código" required placeholder="PW-701" {...campo("codigo")} />
        <Input label="Nombre" required {...campo("nombre")} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Créditos" type="number" min={1} max={10} required {...campo("creditos")} />
          <Input label="Semestre" type="number" min={1} max={10} required {...campo("semestre")} />
        </div>
        <Select
          label="Docente"
          required
          opciones={[{ valor: "", texto: "Selecciona..." }, ...(docentes.data?.datos ?? []).map((d) => ({ valor: d.id, texto: d.nombre }))]}
          {...campo("docenteId")}
        />
        <Button type="submit" cargando={crear.isPending}>Crear</Button>
      </form>
    </Modal>
  );
}

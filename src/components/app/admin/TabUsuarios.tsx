"use client";
import { useState } from "react";
import { useDebounce, useListado, useMutacion, enviarJson } from "@/lib/query/hooks";
import { ErrorApi } from "@/lib/api-client";
import { Table, Paginacion } from "@/components/ui/Table";
import { Alert, Badge, CargandoTabla } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Busqueda, Filtro } from "./Barra";
import { ConfirmarEliminar } from "./ConfirmarEliminar";

type Usuario = { id: string; nombre: string; email: string; rol: "ADMIN" | "DOCENTE" | "ESTUDIANTE"; activo: boolean };
const ROLES = [
  { valor: "", texto: "Todos" },
  { valor: "ADMIN", texto: "Administrador" },
  { valor: "DOCENTE", texto: "Docente" },
  { valor: "ESTUDIANTE", texto: "Estudiante" },
];

export function TabUsuarios() {
  const [q, setQ] = useState("");
  const [rol, setRol] = useState("");
  const [page, setPage] = useState(1);
  const [creando, setCreando] = useState(false);
  const [aEliminar, setAEliminar] = useState<Usuario | null>(null);
  const busqueda = useDebounce(q);

  const { data, isPending, error, isFetching } = useListado<Usuario>("usuarios", { q: busqueda, rol, page, pageSize: 10 });

  const cambiarActivo = useMutacion("usuarios", (u: Usuario) => enviarJson(`/api/usuarios/${u.id}`, "PATCH", { activo: !u.activo }), "Usuario actualizado.");
  const eliminar = useMutacion("usuarios", (id: string) => enviarJson(`/api/usuarios/${id}`, "DELETE"), "Usuario eliminado.");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <Busqueda etiqueta="Buscar por nombre o correo" valor={q} onCambiar={(v) => { setQ(v); setPage(1); }} />
        <Filtro etiqueta="Rol" valor={rol} onCambiar={(v) => { setRol(v); setPage(1); }} opciones={ROLES} />
        <Button onClick={() => setCreando(true)}>Nuevo usuario</Button>
      </div>

      {isPending && <CargandoTabla />}
      {error && <Alert tono="error">{error.message}</Alert>}
      {data && (
        <div className={isFetching ? "opacity-60 transition" : "transition"}>
          <Table
            titulo="Usuarios"
            filas={data.datos}
            claveFila={(u) => u.id}
            columnas={[
              { clave: "nombre", titulo: "Nombre", render: (u) => u.nombre },
              { clave: "email", titulo: "Correo", render: (u) => u.email },
              { clave: "rol", titulo: "Rol", render: (u) => <Badge>{u.rol}</Badge> },
              { clave: "estado", titulo: "Estado", render: (u) => <Badge tono={u.activo ? "exito" : "aviso"}>{u.activo ? "Activo" : "Inactivo"}</Badge> },
              {
                clave: "acciones",
                titulo: "Acciones",
                render: (u) => (
                  <div className="flex justify-end gap-1">
                    <Button variante="fantasma" onClick={() => cambiarActivo.mutate(u)}>{u.activo ? "Desactivar" : "Activar"}</Button>
                    <Button variante="fantasma" onClick={() => setAEliminar(u)} aria-label={`Eliminar a ${u.nombre}`}>Eliminar</Button>
                  </div>
                ),
              },
            ]}
          />
          <div className="mt-3">
            <Paginacion {...data.meta} onCambiar={setPage} />
          </div>
        </div>
      )}

      <NuevoUsuario abierto={creando} onCerrar={() => setCreando(false)} />
      <ConfirmarEliminar
        abierto={aEliminar !== null}
        texto={`¿Eliminar a ${aEliminar?.nombre}?`}
        cargando={eliminar.isPending}
        onCancelar={() => setAEliminar(null)}
        onConfirmar={() => aEliminar && eliminar.mutate(aEliminar.id, { onSettled: () => setAEliminar(null) })}
      />
    </section>
  );
}

function NuevoUsuario({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const vacio = { nombre: "", email: "", password: "", rol: "ESTUDIANTE" };
  const [datos, setDatos] = useState(vacio);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const crear = useMutacion("usuarios", (d: typeof vacio) => enviarJson("/api/usuarios", "POST", d), "Usuario creado.");

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    setErrores({});
    crear.mutate(datos, {
      onSuccess: () => { setDatos(vacio); onCerrar(); },
      // Los errores de validación del servidor (Zod) se muestran junto a cada campo.
      onError: (err) => err instanceof ErrorApi && err.campos && setErrores(Object.fromEntries(err.campos.map((c) => [c.campo, c.mensaje]))),
    });
  };
  const campo = (k: keyof typeof vacio) => ({ value: datos[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setDatos({ ...datos, [k]: e.target.value }), error: errores[k] });

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Nuevo usuario">
      <form onSubmit={enviar} noValidate className="flex flex-col gap-3">
        <Input label="Nombre" required {...campo("nombre")} />
        <Input label="Correo" type="email" required {...campo("email")} />
        <Input label="Contraseña" type="password" required ayuda="Mínimo 8 caracteres, con letras y números" {...campo("password")} />
        <Select label="Rol" required opciones={ROLES.slice(1)} {...campo("rol")} />
        <Button type="submit" cargando={crear.isPending}>Crear</Button>
      </form>
    </Modal>
  );
}

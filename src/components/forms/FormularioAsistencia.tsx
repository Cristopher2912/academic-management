"use client";
/**
 * Formulario de toma de asistencia – Milisen Narváez
 * React Hook Form con useFieldArray: una fila por estudiante, cada una con un grupo de radios.
 * Valida con el mismo esquema Zod del servidor (src/lib/validation/asistencia.ts).
 */
import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { asistenciaRegistrarSchema } from "@/lib/validation/asistencia";
import { api, enviarJson } from "@/lib/api-client";
import { Card, CardTitulo } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Alert, CargandoTabla } from "@/components/ui/Feedback";
import { useToast } from "@/components/ui/Toast";
import { SelectorMateria } from "./SelectorMateria";

type Fila = { matriculaId: string; estudiante: { nombre: string }; asistencias: { estado: string }[] };
const ESTADOS = [
  { valor: "PRESENTE", texto: "Presente" },
  { valor: "ATRASO", texto: "Atraso" },
  { valor: "AUSENTE", texto: "Ausente" },
] as const;

const hoy = () => new Date().toISOString().slice(0, 10);

export function FormularioAsistencia() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [materiaId, setMateriaId] = useState("");
  const [fecha, setFecha] = useState(hoy());

  const lista = useQuery({
    queryKey: ["asistencia", materiaId, fecha],
    queryFn: () => api<{ datos: Fila[] }>(`/api/asistencias?materiaId=${materiaId}&fecha=${fecha}`),
    enabled: materiaId !== "",
  });

  const { control, register, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(asistenciaRegistrarSchema),
    defaultValues: { materiaId: "", fecha: hoy(), registros: [] as { matriculaId: string; estado: "PRESENTE" | "AUSENTE" | "ATRASO" }[] },
  });
  const { fields } = useFieldArray({ control, name: "registros" });

  // Cuando llega la lista del servidor, se carga en el formulario (por defecto "Presente").
  useEffect(() => {
    if (!lista.data) return;
    reset({
      materiaId,
      fecha,
      registros: lista.data.datos.map((f) => ({
        matriculaId: f.matriculaId,
        estado: (f.asistencias[0]?.estado as "PRESENTE" | "AUSENTE" | "ATRASO") ?? "PRESENTE",
      })),
    });
  }, [lista.data, materiaId, fecha, reset]);

  const guardar = useMutation({
    mutationFn: (datos: unknown) => enviarJson<{ guardados: number }>("/api/asistencias", "POST", datos),
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: ["asistencia", materiaId] });
      toast(`Asistencia guardada: ${r.guardados} estudiantes.`);
    },
    onError: (e) => toast(e.message, "error"),
  });

  const nombres = new Map(lista.data?.datos.map((f) => [f.matriculaId, f.estudiante.nombre]));

  return (
    <Card className="flex flex-col gap-4">
      <CardTitulo>Tomar asistencia</CardTitulo>
      <div className="grid gap-4 md:grid-cols-2">
        <SelectorMateria valor={materiaId} onCambiar={setMateriaId} />
        <Input label="Fecha" type="date" value={fecha} max={hoy()} onChange={(e) => setFecha(e.target.value)} />
      </div>

      {lista.isFetching && <CargandoTabla filas={4} />}
      {lista.error && <Alert tono="error">{lista.error.message}</Alert>}

      {lista.data && !lista.isFetching && (
        <form onSubmit={handleSubmit((d) => guardar.mutate(d))} noValidate className="flex flex-col gap-3">
          <ul className="flex flex-col divide-y divide-border dark:divide-slate-800">
            {fields.map((campo, i) => (
              <li key={campo.id} className="py-3">
                <fieldset className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <legend className="font-medium">{nombres.get(campo.matriculaId)}</legend>
                  <div className="flex gap-2">
                    {ESTADOS.map((e) => (
                      <label
                        key={e.valor}
                        className="flex min-h-touch cursor-pointer items-center gap-2 rounded-control border border-border px-3 has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 dark:border-slate-700 dark:has-[:checked]:bg-slate-800"
                      >
                        <input type="radio" value={e.valor} {...register(`registros.${i}.estado`)} className="accent-brand-700" />
                        {e.texto}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </li>
            ))}
          </ul>
          {formState.errors.registros && <Alert tono="error">Revisa la lista de asistencia.</Alert>}
          <Button type="submit" cargando={guardar.isPending} disabled={fields.length === 0} className="self-end">
            Guardar asistencia
          </Button>
        </form>
      )}
    </Card>
  );
}

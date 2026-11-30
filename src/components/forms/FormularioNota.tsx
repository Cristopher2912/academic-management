"use client";
/**
 * Formulario de registro de notas – Milisen Narváez
 * React Hook Form + Zod (el MISMO esquema que valida el servidor: src/lib/validation/notas.ts).
 * - Inputs no controlados con register(): React no re-renderiza en cada tecla.
 * - Errores accesibles (aria-invalid, aria-describedby, role="alert").
 * - useMutation de TanStack Query + invalidateQueries para refrescar la tabla.
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notaRegistrarSchema } from "@/lib/validation/notas";
import { enviarJson, ErrorApi } from "@/lib/api-client";
import { Input, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type Matricula = { id: string; estudiante: { nombre: string } };

export function FormularioNota({ matriculas }: { matriculas: Matricula[] }) {
  const toast = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(notaRegistrarSchema),
    defaultValues: { matriculaId: "", tipo: "PARCIAL1" as const, valor: "" as unknown as number },
    mode: "onBlur", // valida al salir del campo
  });

  const guardar = useMutation({
    mutationFn: (datos: { matriculaId: string; tipo: string; valor: number }) => enviarJson("/api/notas", "POST", datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notas"] }); // la tabla de notas se vuelve a pedir
      toast("Nota guardada. El estudiante fue notificado.");
      reset({ matriculaId: "", tipo: "PARCIAL1", valor: "" as unknown as number });
    },
    onError: (error) => {
      // Errores de validación del servidor se muestran en su campo.
      if (error instanceof ErrorApi && error.campos) {
        error.campos.forEach((c) => setError(c.campo as "valor", { message: c.mensaje }));
      }
      toast(error.message, "error");
    },
  });

  return (
    <form onSubmit={handleSubmit((d) => guardar.mutateAsync(d).catch(() => undefined))} noValidate className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
      <Select
        label="Estudiante"
        required
        error={errors.matriculaId?.message && "Selecciona un estudiante"}
        opciones={[{ valor: "", texto: "Selecciona..." }, ...matriculas.map((m) => ({ valor: m.id, texto: m.estudiante.nombre }))]}
        {...register("matriculaId")}
      />
      <Select
        label="Tipo"
        required
        error={errors.tipo?.message}
        opciones={[
          { valor: "PARCIAL1", texto: "Parcial 1" },
          { valor: "PARCIAL2", texto: "Parcial 2" },
          { valor: "FINAL", texto: "Final" },
        ]}
        {...register("tipo")}
      />
      <Input label="Nota (0 a 10)" required type="number" inputMode="decimal" step="0.01" min={0} max={10} error={errors.valor?.message} {...register("valor")} />
      <Button type="submit" cargando={isSubmitting || guardar.isPending}>
        Guardar
      </Button>
    </form>
  );
}

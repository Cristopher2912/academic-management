"use client";
// Selector de materia del docente (las suyas; la API filtra por rol).
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { Select } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Feedback";

type Materia = { id: string; codigo: string; nombre: string };

export function SelectorMateria({ valor, onCambiar }: { valor: string; onCambiar: (id: string) => void }) {
  const { data, isPending, error } = useQuery({
    queryKey: ["materias", "mias"],
    queryFn: () => api<{ datos: Materia[] }>("/api/materias?pageSize=50"),
  });

  if (isPending) return <Skeleton className="h-16 w-full" />;
  if (error) return <p role="alert" className="text-danger">{error.message}</p>;

  return (
    <Select
      label="Materia"
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
      opciones={[
        { valor: "", texto: "Selecciona una materia" },
        ...data.datos.map((m) => ({ valor: m.id, texto: `${m.codigo} – ${m.nombre}` })),
      ]}
    />
  );
}

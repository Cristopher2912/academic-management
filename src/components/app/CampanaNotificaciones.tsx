"use client";
/**
 * Campana de notificaciones en tiempo real – Cristopher Alquinga
 * - TanStack Query carga las notificaciones de la API REST (/api/notificaciones).
 * - El WebSocket (src/lib/ws-client.ts, de Sarith) avisa al instante: se muestra un toast y se
 *   invalida la consulta para refrescar el contador.
 * - Si el WebSocket no está disponible, la consulta pasa a refrescarse cada 30 s (polling).
 */
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, enviarJson } from "@/lib/api-client";
import { conectarNotificaciones, type EstadoConexion } from "@/lib/ws-client";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

type Notificacion = { id: string; titulo: string; mensaje: string; leida: boolean; createdAt: string };

export function CampanaNotificaciones() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [abierta, setAbierta] = useState(false);
  const [estado, setEstado] = useState<EstadoConexion>("conectando");

  const { data } = useQuery({
    queryKey: ["notificaciones"],
    queryFn: () => api<{ datos: Notificacion[]; sinLeer: number }>("/api/notificaciones"),
    refetchInterval: estado === "sin-conexion" ? 30_000 : false, // polling solo como respaldo
  });

  useEffect(
    () =>
      conectarNotificaciones((n) => {
        toast(`${n.titulo}: ${n.mensaje}`, "info");
        queryClient.invalidateQueries({ queryKey: ["notificaciones"] });
        queryClient.invalidateQueries({ queryKey: ["notas"] });
      }, setEstado),
    [toast, queryClient],
  );

  const marcarLeidas = useMutation({
    mutationFn: () => enviarJson("/api/notificaciones", "PATCH", { todas: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notificaciones"] }),
    onError: (error) => toast(error.message, "error"),
  });

  const sinLeer = data?.sinLeer ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAbierta((a) => !a)}
        aria-expanded={abierta}
        aria-label={`Notificaciones: ${sinLeer} sin leer`}
        className="relative min-h-touch min-w-touch rounded-control text-lg hover:bg-brand-50 dark:hover:bg-slate-800"
      >
        <span aria-hidden>🔔</span>
        {sinLeer > 0 && (
          <span className="absolute right-1 top-1 rounded-full bg-danger px-1.5 text-xs font-bold text-white">{sinLeer}</span>
        )}
        <span
          aria-hidden
          title={`WebSocket: ${estado}`}
          className={cn("absolute bottom-1.5 right-1.5 size-2 rounded-full", estado === "conectado" ? "bg-success" : "bg-slate-400")}
        />
      </button>

      {abierta && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] animate-aparecer rounded-card border border-border bg-surface p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between px-2 py-1">
            <p className="font-semibold">Notificaciones</p>
            {sinLeer > 0 && (
              <button
                className="text-sm text-brand-700 underline dark:text-brand-100"
                onClick={() => marcarLeidas.mutate()}
                disabled={marcarLeidas.isPending}
              >
                Marcar leídas
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {data?.datos.length ? (
              data.datos.map((n) => (
                <li key={n.id} className={cn("rounded-control px-2 py-2 text-sm", !n.leida && "bg-brand-50 dark:bg-slate-800")}>
                  <p className="font-medium">{n.titulo}</p>
                  <p className="text-muted dark:text-slate-400">{n.mensaje}</p>
                </li>
              ))
            ) : (
              <li className="px-2 py-4 text-center text-sm text-muted">Sin notificaciones</li>
            )}
          </ul>
          <p className="px-2 pt-1 text-xs text-muted dark:text-slate-500">Tiempo real: {estado}</p>
        </div>
      )}
    </div>
  );
}

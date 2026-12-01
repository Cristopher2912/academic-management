"use client";
/**
 * Hooks de TanStack Query reutilizables – Cristopher Alquinga
 */
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, enviarJson } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";

export type Pagina<T> = { datos: T[]; meta: { total: number; page: number; pageSize: number; totalPages: number } };

/** Espera a que el usuario deje de escribir (300 ms) antes de buscar: evita una petición por tecla. */
export function useDebounce<T>(valor: T, ms = 300) {
  const [demorado, setDemorado] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setDemorado(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return demorado;
}

/**
 * Listado paginado con búsqueda y filtros (RF-05).
 * - La queryKey incluye los filtros: cada combinación tiene su propia caché.
 * - placeholderData: keepPreviousData mantiene la página anterior visible mientras llega la nueva.
 */
export function useListado<T>(recurso: string, filtros: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([k, v]) => v !== undefined && v !== "" && params.set(k, String(v)));
  return useQuery({
    queryKey: [recurso, filtros],
    queryFn: () => api<Pagina<T>>(`/api/${recurso}?${params.toString()}`),
    placeholderData: keepPreviousData,
  });
}

/**
 * Mutación genérica que, al terminar, INVALIDA la caché del recurso: las tablas se vuelven a pedir solas.
 */
export function useMutacion<V>(recurso: string, fn: (v: V) => Promise<unknown>, mensajeExito: string, extra: string[] = []) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      [recurso, ...extra].forEach((r) => queryClient.invalidateQueries({ queryKey: [r] }));
      toast(mensajeExito);
    },
    onError: (e) => toast(e.message, "error"),
  });
}

export { enviarJson };

"use client";
/**
 * Reusable TanStack Query hooks — Cristopher Alquinga.
 */
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, sendJson } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";

export type PaginatedResult<T> = { data: T[]; meta: { total: number; page: number; pageSize: number; totalPages: number } };

/** Wait for typing to pause (300 ms) before searching to avoid a request per keystroke. */
export function useDebounce<T>(value: T, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

/**
 * Paginated list with search and filters (RF-05).
 * - The queryKey includes filters so each combination has its own cache.
 * - placeholderData: keepPreviousData keeps the previous page visible while the next page loads.
 */
export function useList<T>(resource: string, filters: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => v !== undefined && v !== "" && params.set(k, String(v)));
  return useQuery({
    queryKey: [resource, filters],
    queryFn: () => api<PaginatedResult<T>>(`/api/${resource}?${params.toString()}`),
    placeholderData: keepPreviousData,
  });
}

/**
 * Generic mutation invalidates the resource cache on success so tables refetch automatically.
 */
export function useResourceMutation<V>(resource: string, fn: (v: V) => Promise<unknown>, successMessage: string, extra: string[] = []) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      [resource, ...extra].forEach((r) => queryClient.invalidateQueries({ queryKey: [r] }));
      toast(successMessage);
    },
    onError: (e) => toast(e.message, "error"),
  });
}

export { sendJson };

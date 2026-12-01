"use client";
/** Real-time notifications — Cristopher Alquinga. WebSocket events show a toast and invalidate the query; polling refreshes every 30 seconds when disconnected. */
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, sendJson } from "@/lib/api-client";
import { connectNotifications, type ConnectionState } from "@/lib/ws-client";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

type Notification = { id: string; title: string; message: string; read: boolean; createdAt: string };

export function NotificationBell() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<ConnectionState>("connecting");

  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<{ data: Notification[]; unread: number }>("/api/notifications"),
    refetchInterval: state === "offline" ? 30_000 : false, // Poll only as a fallback.
  });

  useEffect(
    () =>
      connectNotifications((n) => {
        toast(`${n.title}: ${n.message}`, "info");
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
        queryClient.invalidateQueries({ queryKey: ["grades"] });
      }, setState),
    [toast, queryClient],
  );

  const markRead = useMutation({
    mutationFn: () => sendJson("/api/notifications", "PATCH", { all: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    onError: (error) => toast(error.message, "error"),
  });

  const unread = data?.unread ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((a) => !a)}
        aria-expanded={open}
        aria-label={`Notifications: ${unread} unread`}
        className="relative min-h-touch min-w-touch rounded-control text-lg hover:bg-brand-50 dark:hover:bg-slate-800"
      >
        <span aria-hidden>🔔</span>
        {unread > 0 && (
          <span className="absolute right-1 top-1 rounded-full bg-danger px-1.5 text-xs font-bold text-white">{unread}</span>
        )}
        <span
          aria-hidden
          title={`WebSocket: ${state}`}
          className={cn("absolute bottom-1.5 right-1.5 size-2 rounded-full", state === "connected" ? "bg-success" : "bg-slate-400")}
        />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] animate-appear rounded-card border border-border bg-surface p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between px-2 py-1">
            <p className="font-semibold">Notifications</p>
            {unread > 0 && (
              <button
                className="text-sm text-brand-700 underline dark:text-brand-100"
                onClick={() => markRead.mutate()}
                disabled={markRead.isPending}
              >
                Mark as read
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {data?.data.length ? (
              data.data.map((n) => (
                <li key={n.id} className={cn("rounded-control px-2 py-2 text-sm", !n.read && "bg-brand-50 dark:bg-slate-800")}>
                  <p className="font-medium">{n.title}</p>
                  <p className="text-muted dark:text-slate-400">{n.message}</p>
                </li>
              ))
            ) : (
              <li className="px-2 py-4 text-center text-sm text-muted">No notifications</li>
            )}
          </ul>
          <p className="px-2 pt-1 text-xs text-muted dark:text-slate-500">Real time: {state}</p>
        </div>
      )}
    </div>
  );
}

"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Feedback";
import type { FilaReporte } from "./DemoMui";

const DemoMui = dynamic(() => import("./DemoMui"), { ssr: false, loading: () => <Skeleton className="h-96 w-full" /> });

export function DemoMuiCliente({ filas }: { filas: FilaReporte[] }) {
  return <DemoMui filas={filas} />;
}

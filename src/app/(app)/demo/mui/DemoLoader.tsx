"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Feedback";
import type { ReportRow } from "./MuiDemo";

const MuiDemo = dynamic(() => import("./MuiDemo"), { ssr: false, loading: () => <Skeleton className="h-96 w-full" /> });

export function DemoMuiClient({ rows }: { rows: ReportRow[] }) {
  return <MuiDemo rows={rows} />;
}

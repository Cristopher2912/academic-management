"use client";
// Chakra (Emotion) se carga solo en el navegador para no mezclar sus estilos con el render del servidor.
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Feedback";

export const DemoChakraCliente = dynamic(() => import("./DemoChakra"), {
  ssr: false,
  loading: () => <Skeleton className="h-80 w-full" />,
});

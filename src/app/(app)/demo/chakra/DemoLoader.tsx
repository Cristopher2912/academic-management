"use client";
// Load Chakra in the browser to keep Emotion styles separate from server rendering.
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Feedback";

export const DemoChakraClient = dynamic(() => import("./ChakraDemo"), {
  ssr: false,
  loading: () => <Skeleton className="h-80 w-full" />,
});

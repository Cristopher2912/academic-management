"use server";
import { idSchema } from "@/lib/validation/common";
import { requireStudentAccess } from "@/server/authz";
import { generateAnalysis, studentSummary, type Analysis } from "@/server/ai";
import { applyRateLimit } from "@/server/rate-limit";

export type AIState = { analysis?: Analysis; source?: "ai" | "rules"; error?: string };

export async function requestAnalysis(_previous: AIState, formData: FormData): Promise<AIState> {
  const id = idSchema.safeParse(formData.get("studentId"));
  if (!id.success) return { error: "Invalid student." };
  try {
    const user = await requireStudentAccess(id.data); // Use the same authorization as the API (A01).
    // Limit analyses to 10 per user per minute to control cost and abuse.
    if (!applyRateLimit(`ai:${user.id}`, 10, 60_000).allowed) return { error: "Wait a moment before requesting another analysis." };
    const { source, ...analysis } = await generateAnalysis(await studentSummary(id.data));
    return { analysis, source };
  } catch {
    return { error: "Could not generate the analysis." };
  }
}

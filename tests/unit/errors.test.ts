
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { HttpError, errorResponse } from "@/lib/errors";

describe("Error handling", () => {
  it("returns a generic 500 without internal error details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const r = errorResponse(new Error("connect ECONNREFUSED 10.0.0.5:5432 password=private-test-secret"));
    const body = await r.json();
    expect(r.status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("ECONNREFUSED");
    expect(JSON.stringify(body)).not.toContain("private-test-secret");
  });
  it("preserves the HTTP status and public error message", async () => {
    const r = errorResponse(new HttpError(403, "You do not have permission."));
    expect(r.status).toBe(403);
    expect((await r.json()).error).toBe("You do not have permission.");
  });
  it("returns 400 with field information for validation errors", async () => {
    const result = z.object({ value: z.number().max(10) }).safeParse({ value: 20 });
    const r = errorResponse(result.error);
    expect(r.status).toBe(400);
    expect((await r.json()).fields[0].field).toBe("value");
  });
});

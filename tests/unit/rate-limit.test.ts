
import { describe, expect, it } from "vitest";
import { checkRateLimit, applyRateLimit } from "@/server/rate-limit";

describe("Rate limiting", () => {
  it("blocks the sixth attempt within the time window", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 5; i++) expect(applyRateLimit(key, 5, 60_000).allowed).toBe(true);
    expect(applyRateLimit(key, 5, 60_000).allowed).toBe(false);
    expect(checkRateLimit(key, 5).blocked).toBe(true);
  });
  it("does not block an unused key", () => {
    expect(checkRateLimit(`new:${Math.random()}`, 5).blocked).toBe(false);
  });
});

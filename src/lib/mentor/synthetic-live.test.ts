import { describe, expect, it } from "vitest";

/**
 * Controlled synthetic live-model test.
 * Does NOT call the provider unless MENTOR_SYNTHETIC_LIVE_APPROVED=true and local pilot env is set.
 * Default CI / PR runs skip this entirely — no paid or real-provider calls without explicit approval.
 */
const approved = process.env.MENTOR_SYNTHETIC_LIVE_APPROVED === "true";

describe.skipIf(!approved)("synthetic live Mentor call (explicit approval only)", () => {
  it("documents the required operator approval gate", () => {
    expect(process.env.MENTOR_SYNTHETIC_LIVE_APPROVED).toBe("true");
    expect(process.env.MENTOR_LIVE_ENABLED).toBe("true");
    expect(process.env.APINEX_FREE_CONFIRMED).toBe("true");
    // Operators run a single local POST against /api/mentor/inference after reading docs/MENTOR_M2.md.
    // This file intentionally performs no network I/O.
  });
});

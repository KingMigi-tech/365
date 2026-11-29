import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createMemoryQuota, estimateReservationMicroUsd } from "./quota.server";

describe("mentor quota", () => {
  it("enforces per-subject and global daily micro-USD ceilings", async () => {
    const now = vi.fn(() => Date.parse("2026-11-29T12:00:00.000Z"));
    const quota = createMemoryQuota(
      {
        perSubjectDaily: 2,
        perSubjectMinute: 5,
        globalDailyMicroUsd: 15,
        perRequestMicroUsd: 10,
      },
      now,
    );
    expect(
      await quota.reserve({
        subject: "a",
        requestId: "1",
        maxInputTokens: 1,
        maxOutputTokens: 1,
        estimatedMicroUsd: 10,
      }),
    ).toBe(true);
    expect(
      await quota.reserve({
        subject: "a",
        requestId: "2",
        maxInputTokens: 1,
        maxOutputTokens: 1,
        estimatedMicroUsd: 10,
      }),
    ).toBe(false);
    expect(
      await quota.reserve({
        subject: "b",
        requestId: "3",
        maxInputTokens: 1,
        maxOutputTokens: 1,
        estimatedMicroUsd: 10,
      }),
    ).toBe(false);
  });

  it("estimates worst-case reservation cost in integer micro-USD", () => {
    expect(
      estimateReservationMicroUsd(1_000_000, 1_000_000, {
        inputPerMillionMicroUsd: 100,
        outputPerMillionMicroUsd: 300,
      }),
    ).toBe(400);
  });
});

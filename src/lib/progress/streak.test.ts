import { describe, expect, it } from "vitest";
import { localDateString, nextStreak, previousLocalDate } from "./streak";

describe("streak adjacency (learner timezone)", () => {
  it("formats local calendar dates in a timezone", () => {
    // 2026-11-22 01:00 UTC is still 21 Nov in America/New_York (EST).
    const d = new Date("2026-11-22T01:00:00.000Z");
    expect(localDateString(d, "UTC")).toBe("2026-11-22");
    expect(localDateString(d, "America/New_York")).toBe("2026-11-21");
  });

  it("increments on adjacent local days", () => {
    const result = nextStreak({
      lastActiveDate: "2026-11-21",
      current: 3,
      longest: 5,
      todayLocal: "2026-11-22",
      timeZone: "UTC",
    });
    expect(result.current).toBe(4);
    expect(result.longest).toBe(5);
  });

  it("does not double-count the same local day", () => {
    const result = nextStreak({
      lastActiveDate: "2026-11-22",
      current: 4,
      longest: 5,
      todayLocal: "2026-11-22",
      timeZone: "UTC",
    });
    expect(result.current).toBe(4);
  });

  it("resets after a long gap", () => {
    const result = nextStreak({
      lastActiveDate: "2026-11-01",
      current: 10,
      longest: 10,
      todayLocal: "2026-11-22",
      timeZone: "UTC",
    });
    expect(result.current).toBe(1);
    expect(result.longest).toBe(10);
  });

  it("handles UTC midnight boundary via previousLocalDate", () => {
    expect(previousLocalDate("2026-11-22", "UTC")).toBe("2026-11-21");
  });
});

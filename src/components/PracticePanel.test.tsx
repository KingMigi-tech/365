/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { day01 } from "@/curriculum/days/day-01";
import { day04 } from "@/curriculum/days/day-04";
import { PracticePanel } from "./PracticePanel";

afterEach(() => cleanup());

describe("PracticePanel honesty gates", () => {
  it("requires all four Day 1 comparisons before practice can complete", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<PracticePanel items={day01.guidedPractice} completed={false} onComplete={onComplete} />);

    const completeBtn = screen.getByRole("button", { name: /mark practice complete/i });
    expect((completeBtn as HTMLButtonElement).disabled).toBe(true);

    const item = day01.guidedPractice[0];
    if (item.kind !== "compare") throw new Error("expected compare");

    // Solve only one row — still gated.
    await user.click(screen.getByRole("button", { name: /loaf of bread.*Buying a product/i }));
    expect((completeBtn as HTMLButtonElement).disabled).toBe(true);

    for (const opt of item.options) {
      const side = opt.correctSide === "left" ? item.leftLabel : item.rightLabel;
      const btn = screen.getByRole("button", {
        name: new RegExp(`${opt.text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} — ${side}`, "i"),
      });
      if (!(btn as HTMLButtonElement).disabled) {
        await user.click(btn);
      }
    }

    expect((completeBtn as HTMLButtonElement).disabled).toBe(false);
    await user.click(completeBtn);
    expect(onComplete).toHaveBeenCalled();
  });

  it("requires all three Day 4 chart questions before practice can complete", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<PracticePanel items={day04.guidedPractice} completed={false} onComplete={onComplete} />);

    const completeBtn = screen.getByRole("button", { name: /mark practice complete/i });
    expect((completeBtn as HTMLButtonElement).disabled).toBe(true);

    const item = day04.guidedPractice[0];
    if (item.kind !== "chart_identify") throw new Error("expected chart_identify");

    await user.click(screen.getByRole("button", { name: /Thu \(24\)/i }));
    expect((completeBtn as HTMLButtonElement).disabled).toBe(true);

    await user.click(screen.getByRole("button", { name: /next question/i }));
    await user.click(screen.getByRole("button", { name: /Mon \(20\)/i }));
    await user.click(screen.getByRole("button", { name: /next question/i }));
    await user.click(screen.getByRole("button", { name: /Tue \(22\)/i }));

    expect((completeBtn as HTMLButtonElement).disabled).toBe(false);
  });
});

import { expect, test } from "@playwright/test";
import { completeTeachSteps, seedCompletedDays } from "./helpers";

test("Day 4 chart practice answers via plotted points", async ({ page }) => {
  await seedCompletedDays(page, [1, 2, 3]);
  await page.goto("/learn/4");
  await expect(page.getByRole("heading", { name: /Time and price/i })).toBeVisible();

  await completeTeachSteps(page, 3);
  await expect(page.getByText(/Educational sample/i).first()).toBeVisible();
  await page.getByRole("button", { name: /Thu \(24\)/i }).click();
  await page.getByRole("button", { name: /Next question/i }).click();
  await page.getByRole("button", { name: /Mon \(20\)/i }).click();
  await page.getByRole("button", { name: /Next question/i }).click();
  await page.getByRole("button", { name: /Tue \(22\)/i }).click();
  await expect(page.getByRole("button", { name: /Mark practice complete/i })).toBeEnabled();
});

test("Day 6 OHLC builder enforces invariant in lab", async ({ page }) => {
  await seedCompletedDays(page, [1, 2, 3, 4, 5, 6]);
  await page.goto("/lab");
  const builder = page.getByText(/OHLC candle builder/i);
  await expect(builder).toBeVisible();
  await builder.scrollIntoViewIfNeeded();
  await page.getByLabel(/^Low$/i).fill("30");
  await expect(page.getByRole("status", { name: "Invalid" })).toBeVisible();
  await page.getByLabel(/^Low$/i).fill("20");
  await expect(page.getByRole("status", { name: "Valid OHLC" })).toBeVisible();
});

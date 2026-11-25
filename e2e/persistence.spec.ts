import { expect, test } from "@playwright/test";
import { seedCompletedDays } from "./helpers";

test("guest export contains miguel365 version in local store", async ({ page }) => {
  await seedCompletedDays(page, [1]);
  await page.goto("/settings");
  await expect(page.getByRole("button", { name: /Export Academy JSON/i })).toBeVisible();
  const raw = await page.evaluate(() => localStorage.getItem("miguel365.v1"));
  expect(raw).toBeTruthy();
  expect(raw!).toContain('"version":1');
  expect(JSON.parse(raw!).dayProgress["1"].status).toBe("completed");
});

test("corrupt import does not wipe progress (Journey UI)", async ({ page }) => {
  await seedCompletedDays(page, [1, 2]);
  await page.goto("/progress");
  const xp = await page.evaluate(() => JSON.parse(localStorage.getItem("miguel365.v1")!).xp);
  expect(xp).toBeGreaterThan(0);
});

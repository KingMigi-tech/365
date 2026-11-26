import { expect, test } from "@playwright/test";

test.describe("The Journey /world slice", () => {
  test("start $10 life, make a choice, persist after refresh", async ({ page }) => {
    await page.goto("/world/records");
    await expect(page.getByRole("heading", { name: /Live a life/i })).toBeVisible();
    await page.getByRole("button", { name: /The \$10 Start/i }).click();
    await page.getByRole("button", { name: /Enter the fictional city/i }).click();
    await expect(page.getByText(/World day 1/i)).toBeVisible();
    await expect(page.getByText("$10.00 MGL", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: /Do a small paid task/i }).click();
    await expect(page.getByText(/Why did this happen/i)).toBeVisible();
    await expect(page.getByText(/World day 2/i)).toBeVisible();

    await page.reload();
    await expect(page.getByText(/World day 2/i)).toBeVisible();
    const raw = await page.evaluate(() => localStorage.getItem("miguel365.world.v1"));
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).world.scenarioId).toBe("ten_dollar_start");

    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: /Backup \(world only\)/i })).toBeVisible();
    await page.getByRole("button", { name: /Export life/i }).click();
    const backup = page.getByRole("textbox", { name: /World backup JSON/i });
    await expect(backup).not.toHaveValue("");
    await expect(backup).toHaveValue(/miguel365\.world\.backup/);
  });
});

import { expect, test } from "@playwright/test";
import { completeTeachSteps, resetGuestStorage } from "./helpers";

test.describe("Day 1 beginner flow", () => {
  test("practice gates, fail quiz, retry, reflect, refresh persists", async ({ page }) => {
    await resetGuestStorage(page);
    await page.goto("/learn/1");
    await expect(page.getByRole("heading", { name: /What a stock is/i })).toBeVisible();

    await completeTeachSteps(page, 3);
    await expect(page.getByRole("button", { name: /Mark practice complete/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Mark practice complete/i })).toBeDisabled();

    await page.getByRole("button", { name: /loaf of bread.*Buying a product/i }).click();
    await expect(page.getByRole("button", { name: /Mark practice complete/i })).toBeDisabled();

    await page.getByRole("button", { name: /bakery company.*Owning a share/i }).click();
    await page.getByRole("button", { name: /bicycle.*Buying a product/i }).click();
    await page.getByRole("button", { name: /stake can gain.*Owning a share/i }).click();

    await expect(page.getByRole("button", { name: /Mark practice complete/i })).toBeEnabled();
    await page.getByRole("button", { name: /Mark practice complete/i }).click();

    await page.locator("fieldset").nth(0).getByLabel(/coupon/i).check();
    await page.locator("fieldset").nth(1).getByLabel(/identical/i).check();
    await page.locator("fieldset").nth(2).getByLabel(/2%/i).check();
    await page.getByRole("button", { name: /Submit quiz/i }).click();
    await expect(page.getByText(/Needs review/i)).toBeVisible();
    await page.getByRole("button", { name: /Review \/ Retry quiz/i }).click();

    await page.locator("fieldset").nth(0).getByLabel(/unit of ownership/i).check();
    await page.locator("fieldset").nth(1).getByLabel(/stake in a business/i).check();
    await page.locator("fieldset").nth(2).getByLabel(/1%/i).check();
    await page.getByRole("button", { name: /Submit quiz/i }).click();

    await page.getByLabel(/Your reflection/i).fill(
      "A stock is an ownership slice of a company, not a product I consume.",
    );
    await page.getByRole("button", { name: /Save reflection/i }).click();
    await expect(page.getByText(/Day 1 complete/i)).toBeVisible();

    await page.reload();
    await expect(page.getByText(/Day 1 complete/i)).toBeVisible();

    await page.goto("/learn/2");
    await expect(page.getByRole("heading", { level: 1, name: /What an ETF is/i })).toBeVisible();
  });
});

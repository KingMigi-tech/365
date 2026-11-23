import { expect, test } from "@playwright/test";

test("skip link and main landmark exist", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Skip to content/i })).toBeAttached();
  await expect(page.locator("#main-content")).toBeVisible();
  await expect(page.getByRole("navigation").first()).toBeVisible();
});

test("mobile nav shows Lab and Settings", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: /Mobile/i })).toBeVisible();
  await expect(page.getByRole("navigation", { name: /Mobile/i }).getByRole("link", { name: "Lab" })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: /Mobile/i }).getByRole("link", { name: "Settings" }),
  ).toBeVisible();
});

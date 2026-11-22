import { expect, test } from "@playwright/test";

test.describe("Miguel Market Lab Explorer", () => {
  test("inspect chart, wait with reason, reveal, persist after refresh", async ({ page }) => {
    await page.goto("/lab");
    await expect(page.getByRole("heading", { name: /MGL/i })).toBeVisible();
    await expect(page.getByText(/Fictional prices/i).first()).toBeVisible();

    await page.getByRole("button", { name: "Price", exact: true }).click();
    await page.getByPlaceholder(/waiting because/i).fill(
      "I want to see how the next session opens before planning a trade.",
    );
    await page.getByRole("button", { name: /Wait · then reveal next session/i }).click();
    await expect(page.getByText(/Session .* revealed/i).first()).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: /MGL/i })).toBeVisible();
    const raw = await page.evaluate(() => localStorage.getItem("miguel365.marketlab.v1"));
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).meta.symbol).toBe("MGL");
  });

  test("mobile viewport shows lab controls", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/lab");
    await expect(page.getByRole("button", { name: /New random seed/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Wait · then reveal/i })).toBeVisible();
  });
});

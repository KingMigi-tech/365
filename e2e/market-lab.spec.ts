import { expect, test } from "@playwright/test";

test.describe("Miguel Market Lab Explorer", () => {
  test("inspect chart, wait with reason, reveal, persist after refresh", async ({ page }) => {
    await page.goto("/lab");
    await expect(page.getByRole("heading", { name: /MGL/i })).toBeVisible();
    await expect(page.getByText(/Fictional/i).first()).toBeVisible();
    await expect(page.getByRole("slider", { name: /Session playhead/i })).toBeVisible();
    await expect(page.getByTestId("lab-chart")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Play$/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Pause$/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Replay tape/i })).toBeVisible();
    await expect(page.getByTestId("lab-chart").getByRole("button", { name: "Next session" })).toBeVisible();
    await expect(page.getByText(/Simulated Live|Replay/).first()).toBeVisible();

    const sessionLabel = page.getByText(/Session \d+ visible/);
    await expect(sessionLabel).toBeVisible();
    const sessionBefore = await sessionLabel.textContent();
    await page.getByRole("button", { name: /^2×$/ }).click();
    await page.waitForTimeout(8_000);
    await expect(sessionLabel).toHaveText(sessionBefore ?? "");

    await page.getByRole("button", { name: "Price", exact: true }).click();
    const reason = page.locator('textarea:visible[placeholder*="waiting" i]');
    await reason.fill("I want to see how the next session opens before planning a trade.");
    await page
      .locator('input:visible[placeholder*="prior session low" i]')
      .fill("A close below the prior session low would invalidate.");
    await page.getByRole("button", { name: /Wait · then reveal next session/i }).click();
    await expect(page.getByRole("heading", { name: "Reveal" })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("section").filter({ has: page.getByRole("heading", { name: "Reveal" }) })).toContainText(
      /Session .* revealed/i,
    );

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
    await expect(page.getByRole("button", { name: /Wait · then reveal/i }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /^Coach$/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Pause$/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Full screen/i })).toBeVisible();
  });
});

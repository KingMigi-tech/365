import { test, expect } from "@playwright/test";

test.use({ video: "on" });
test("opening review plays real eyelid frames, pauses, and preserves saves", async ({ page }, info) => {
  await page.addInitScript(() => { localStorage.setItem("animation-review-sentinel", "unchanged"); });
  await page.goto("/world/episode/review");
  const tracks = page.getByTestId("animation-track-status");
  await expect(tracks.locator('[data-track="blink"]')).toHaveAttribute("data-active", "true");
  await expect(tracks.locator('[data-track="breathing"]')).toHaveAttribute("data-active", "false");
  await expect(tracks.locator('[data-track="gaze"]')).toHaveAttribute("data-active", "false");
  await expect(page.getByTestId("animation-frame-inspector")).toBeVisible();
  const scene = page.getByTestId("opening-animation");
  await scene.scrollIntoViewIfNeeded();
  const play = page.getByRole("button", { name: "Play sequence", exact: true });
  await expect(play).toBeEnabled();
  const before = await page.evaluate(() => JSON.stringify(localStorage));
  await play.click();
  await scene.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('[data-testid="opening-animation"]')?.getAttribute("data-frame") === "2", undefined, { polling: "raf", timeout: 5000 });
  await page.getByRole("button", { name: "Pause sequence", exact: true }).click();
  const stopped = await scene.getAttribute("data-time");
  await page.waitForTimeout(200);
  expect(await scene.getAttribute("data-time")).toBe(stopped);
  await page.getByRole("button", { name: "Reset sequence" }).click();
  await play.click();
  await scene.scrollIntoViewIfNeeded();
  await expect(page.getByTestId("review-choice-preview")).toBeVisible({ timeout: 15000 });
  await scene.screenshot({ path: `docs/episode01-animation/${info.project.name}-opening.png` });
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(before);
  await page.getByRole("button", { name: "Closed eyes", exact: true }).click();
  await expect(scene).toHaveAttribute("data-frame", "2");
  await scene.screenshot({ path: `docs/episode01-animation/${info.project.name}-closed.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("reduced motion holds static and keyboard skip only exposes a preview", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/world/episode/review");
  await expect(page.getByRole("button", { name: "Play sequence", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Skip to choice preview" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("review-choice-preview")).toBeVisible();
  await expect(page.getByTestId("opening-animation")).toHaveAttribute("data-active", "false");
});

test("hidden page freezes the animation clock", async ({ page }) => {
  await page.goto("/world/episode/review");
  await page.getByRole("button", { name: "Play sequence", exact: true }).click();
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, value: true }); document.dispatchEvent(new Event("visibilitychange")); });
  const scene = page.getByTestId("opening-animation");
  await expect(scene).toHaveAttribute("data-active", "false");
  const stopped = await scene.getAttribute("data-time");
  await page.waitForTimeout(200);
  expect(await scene.getAttribute("data-time")).toBe(stopped);
});

import { expect, test } from "@playwright/test";
import { withActiveEvent } from "../src/domain/life/engine";
import { createInitialLifeState } from "../src/domain/life/scenarios";

for (const scenario of [null, "new_professional", "ten_dollar_start", "connected_lives"] as const) {
  test(`Life opens with artwork and preserves ${scenario ?? "empty"} save`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const state = scenario ? withActiveEvent(createInitialLifeState({ scenarioId: scenario, seed: 65 })) : null;
    if (state) await page.evaluate(s => localStorage.setItem("miguel365.world.v1", JSON.stringify(s)), state);
    await page.goto("/world");
    const player = page.getByTestId("episode-player");
    await expect(player).toBeVisible();
    if (scenario === "connected_lives") await expect(player).toHaveAttribute("data-beat", "opening");
    else await expect(page.getByRole("button", { name: state ? "Play The Last Hundred" : "Begin episode", exact: true })).toBeVisible();
    await page.reload();
    await expect(player).toBeVisible();
    await expect.poll(() => page.locator(".episode-stage img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.getByRole("heading", { name: "Why did this happen?", exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("miguel365.world.v1") ?? "null"))).toEqual(state);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("visual-life.png"), fullPage: true });
    await page.getByRole("link", { name: "Records & saved lives" }).click();
    await expect(page).toHaveURL(/\/world\/records$/);
    await page.getByRole("link", { name: "Back to the story", exact: true }).click();
    await expect(player).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("miguel365.world.v1") ?? "null"))).toEqual(state);
  });
}

import { expect, test } from "@playwright/test";
import { withActiveEvent } from "../src/domain/life/engine";
import { createInitialLifeState } from "../src/domain/life/scenarios";

test.use({ video: "on" });

for (const branch of [
  { name: "phone", choice: "a01_keep_phone", cash: 8500, rent: "a01_pay_early", final: 1000 },
  { name: "food", choice: "a01_food_first", cash: 7800, rent: "a01_wait_rent", final: 7800 },
  { name: "pawn", choice: "a01_pawn_radio", cash: 13500, rent: "a01_payday_loan", final: 17500 },
]) {
  test(`complete ${branch.name} episode, refresh and export`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/world/episode");
    await page.getByRole("button", { name: "Begin episode" }).click();
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "opening");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.reload();
    await expect(page.getByText(/left\. Enough to do something/, { exact: false }).first()).toBeVisible();
    await page.getByRole("button", { name: "Skip dialogue" }).click();
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "first-choice");
    const choose = page.locator(`[data-choice="${branch.choice}"]`);
    // Native keyboard activation must work: old prototype swallowed Enter globally.
    await choose.focus(); await page.keyboard.press("Enter");
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "consequence");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("miguel365.world.v1")!));
    expect(saved.cashMinor).toBe(branch.cash);
    expect(saved.history).toHaveLength(1);
    await page.reload();
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "consequence");
    const sceneImage = page.locator(".episode-stage img");
    await expect(sceneImage).toHaveAttribute("src", new RegExp(
      branch.name === "phone" ? "evening-phone-v2" : branch.name === "food" ? "evening-food-v2" : "evening-pawn-v3",
    ));
    await expect(page.locator(".episode-stage")).toHaveAttribute("data-art-key", branch.name);
    await expect.poll(() => sceneImage.evaluate((e) => (e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth > 0)).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `docs/episode01-proof/${info.project.name}-${branch.name}.png`, fullPage: true });
    await page.getByRole("button", { name: "Records", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog").getByText(`$${(branch.cash / 100).toFixed(2)} MGL`, { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Records", exact: true })).toBeFocused();
    await page.getByRole("button", { name: "Skip dialogue" }).click();
    await page.locator(`[data-choice="${branch.rent}"]`).click();
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "rent-consequence");
    await page.getByRole("button", { name: "Skip dialogue" }).click();
    await page.locator('[data-choice="a01_finish_rest"]').click();
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "ending");
    await page.getByRole("button", { name: "Skip dialogue" }).click();
    await expect(page.getByText("EPISODE COMPLETE", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "credits");
    const final = await page.evaluate(() => JSON.parse(localStorage.getItem("miguel365.world.v1")!));
    expect(final.cashMinor).toBe(branch.final);
    expect(final.history).toHaveLength(3);
    expect(final.narrative.activeStoryId).toBe("A02");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download save", exact: true }).click();
    await (await download).saveAs(info.outputPath("episode-backup.json"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test("visiting episode never overwrites a New Professional save", async ({ page }) => {
  const life = withActiveEvent(createInitialLifeState({ scenarioId: "new_professional", seed: 65 }));
  await page.addInitScript((s) => localStorage.setItem("miguel365.world.v1", JSON.stringify(s)), life);
  await page.goto("/world/episode");
  await expect(page.getByText("Your life is saved.", { exact: true })).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("miguel365.world.v1")!));
  expect(saved).toEqual(life);
});

test("progressive dialogue reveals before advancing and reduced motion disables loops", async ({ page }) => {
  await page.goto("/world/episode");
  await page.getByRole("button", { name: "Begin episode" }).click();
  await page.getByRole("button", { name: "Show full line", exact: true }).click();
  await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "opening");
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByTestId("episode-player")).toHaveAttribute("data-motion", "false");
  expect(await page.locator(".episode-raindrop").first().evaluate((e) => getComputedStyle(e).display)).toBe("none");
});

test("review uses real eyelid frames, independently animated rain, no save writes", async ({ page }, info) => {
  await page.goto("/world/episode/review");
  await expect(page.getByRole("heading", { name: "Visual storyboard" })).toBeVisible();
  await page.getByTestId("motion-study").scrollIntoViewIfNeeded();
  const sprite = page.getByTestId("character-sprite");
  const positions = new Set<string>();
  for (let i = 0; i < 48; i++) {
    positions.add(await sprite.evaluate((e) => getComputedStyle(e).backgroundPosition));
    await page.waitForTimeout(100);
  }
  expect(positions.size).toBeGreaterThanOrEqual(3);
  await page.getByRole("button", { name: "Reaction pose", exact: true }).click();
  await expect(sprite).toHaveAttribute("data-frame", "3");
  await page.screenshot({ path: `docs/episode01-proof/${info.project.name}-motion-review.png`, fullPage: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await sprite.evaluate((e) => getComputedStyle(e).animationName)).toBe("none");
  expect(await page.evaluate(() => localStorage.getItem("miguel365.world.v1"))).toBeNull();
  const broken = await page.locator("img").evaluateAll((imgs) => imgs.filter((i) => !(i as HTMLImageElement).complete || (i as HTMLImageElement).naturalWidth === 0).map((i) => i.getAttribute("src")));
  expect(broken).toEqual([]);
});

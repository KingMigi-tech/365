import { chromium, expect } from "@playwright/test";

const base = process.argv[2] ?? "https://miguel-365.miguel365.workers.dev";
const browser = await chromium.launch();
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(`${base}/world/episode`);
    expect(response.status()).toBe(200);
    await page.getByRole("button", { name: "Begin episode" }).click();
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "opening");
    await page.getByRole("button", { name: "Skip dialogue" }).click();
    await page.locator('[data-choice="a01_keep_phone"]').click();
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "consequence");
    await page.reload();
    await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "consequence");
    await expect.poll(() => page.locator(".episode-stage img").evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    const cash = await page.evaluate(() => JSON.parse(localStorage.getItem("miguel365.world.v1")).cashMinor);
    expect(cash).toBe(8500);
    expect(errors).toEqual([]);
    console.log(JSON.stringify({ width, status: response.status(), cashMinor: cash, refresh: "passed", art: "loaded", pageErrors: errors }));
    await page.close();
  }
} finally {
  await browser.close();
}

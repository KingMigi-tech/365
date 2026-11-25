import { chromium } from 'playwright';
import { mkdir, copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Isolated browser contexts: never connects to the founder's browser profile.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:3101';
const out = resolve('docs/episode01-proof');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [];
async function ready(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.querySelectorAll('.episode-stage img')].every((img) => img.complete && img.naturalWidth > 0));
}
async function line(page) {
  const reveal = page.getByRole('button', { name: 'Show full line', exact: true });
  if (await reveal.isVisible()) await reveal.click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
}
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: resolve('test-results/episode-capture'), size: { width: 1440, height: 900 } } });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${baseURL}/world/episode`);
  await ready(page); await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/desktop-title.png`, fullPage: true });
  await page.getByRole('button', { name: 'Begin episode' }).click();
  await ready(page); await page.waitForTimeout(1800);
  await page.screenshot({ path: `${out}/desktop-opening.png`, fullPage: true });
  await line(page); await line(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/desktop-landlord.png`, fullPage: true });
  await line(page); await line(page); await line(page); await line(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/desktop-choice.png`, fullPage: true });
  await page.locator('[data-choice="a01_keep_phone"]').click();
  await ready(page); await page.waitForTimeout(1800);
  await page.screenshot({ path: `${out}/desktop-phone.png`, fullPage: true });
  await line(page); await line(page); await line(page); await line(page);
  await page.waitForTimeout(1500);
  await page.locator('[data-choice="a01_pay_early"]').click();
  await line(page); await line(page);
  await page.waitForTimeout(1500);
  await page.locator('[data-choice="a01_finish_rest"]').click();
  await line(page); await line(page);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Records', exact: true }).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/desktop-records.png`, fullPage: true });
  const video = page.video(); await context.close();
  await copyFile(await video.path(), `${out}/episode01-walkthrough.webm`);

  for (const branch of ['food', 'pawn']) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); await p.goto(`${baseURL}/world/episode`);
    await p.getByRole('button', { name: 'Begin episode' }).click();
    await p.getByRole('button', { name: 'Skip dialogue' }).click();
    await p.locator(`[data-choice="${branch === 'food' ? 'a01_food_first' : 'a01_pawn_radio'}"]`).click();
    await p.waitForFunction((name) => document.querySelector('.episode-stage img')?.getAttribute('src')?.includes(name), branch === 'food' ? 'evening-food' : 'room-rent-worry');
    await ready(p); await p.screenshot({ path: `${out}/desktop-${branch}.png`, fullPage: true }); await ctx.close();
  }
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const mp = await mobile.newPage(); await mp.goto(`${baseURL}/world/episode`);
  await mp.getByRole('button', { name: 'Begin episode' }).click();
  await mp.getByRole('button', { name: 'Skip dialogue' }).click();
  await ready(mp); await mp.screenshot({ path: `${out}/mobile-choice.png`, fullPage: true });
  await mobile.close();

  const motion = await browser.newContext({ viewport: { width: 1280, height: 900 }, recordVideo: { dir: resolve('test-results/episode-capture'), size: { width: 1280, height: 900 } } });
  const rp = await motion.newPage(); await rp.goto(`${baseURL}/world/episode/review`);
  await rp.locator('.review-motion-section').scrollIntoViewIfNeeded();
  await rp.getByTestId('motion-study').scrollIntoViewIfNeeded();
  await rp.evaluate(() => document.fonts.ready);
  await rp.waitForTimeout(9000);
  await rp.getByRole('button', { name: 'Eyes closed', exact: true }).click();
  await rp.waitForTimeout(1000);
  await rp.getByTestId('motion-study').screenshot({ path: `${out}/motion-eyes-closed.png` });
  await rp.getByRole('button', { name: 'Reaction pose', exact: true }).click();
  await rp.waitForTimeout(2000);
  await rp.getByTestId('motion-study').screenshot({ path: `${out}/motion-reaction.png` });
  const mv = rp.video(); await motion.close();
  await copyFile(await mv.path(), `${out}/motion-proof.webm`);
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Captured desktop/mobile scenes, full phone playthrough, and separate blink/rain proof. No page errors.');
} finally { await browser.close(); }

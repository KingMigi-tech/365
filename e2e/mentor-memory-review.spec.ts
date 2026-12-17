import { expect, test, chromium, type Page } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { createServer } from "node:net";

const sessionKey = "miguel365.mentor.memory.v1";
const legacyKey = "miguel365.mentor.memory.v1";

test.describe("M9.1 memory acceptance (guest session-only)", () => {
async function openMemory(page: Page, base = "/lab") {
  await page.goto(base);
  const toggle = page.getByRole("button", { name: "View context", exact: true });
  if (await toggle.isVisible()) await toggle.click();
  await expect(page.locator(".mentor-memory")).toBeVisible();
}
async function addGoal(page: Page, value: string) {
  await page.getByRole("button", { name: "Enable Mentor memory" }).click();
  await page.getByLabel("Learning goal", { exact: true }).fill(value);
  await page.getByRole("button", { name: "Add goal", exact: true }).click();
  await expect(page.locator(".mentor-memory-list")).toContainText(value);
}
async function ask(page: Page, query: string) {
  await page.getByRole("textbox", { name: "Your question" }).fill(query);
  await page.getByRole("button", { name: /^Send/ }).click();
  await expect(page.locator(".mentor-answer").last()).toBeVisible();
}
test.beforeEach(async ({ page }) => { await page.route(/apinex\./, r => r.abort()); });

test("B01: guest memory does not survive a full browser process restart (account sync is M9.8)", async ({}, info) => {
  test.skip(info.project.name !== "chromium", "One actual Chromium process restart is sufficient; UI cases also run mobile");
  test.setTimeout(120000);
  const port = await new Promise<number>(resolve => { const socket = createServer(); socket.listen(0, "127.0.0.1", () => { const address = socket.address(); const p = typeof address === "object" && address ? address.port : 0; socket.close(() => resolve(p)); }); });
  const origin = `http://127.0.0.1:${port}`;
  const profile = await mkdtemp(path.join(tmpdir(), "mentor-m91-review-"));
  async function startApp() {
    const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], { cwd: process.cwd(), windowsHide: true, stdio: "ignore" });
    try {
      await expect.poll(async () => { try { return (await fetch(`${origin}/lab`)).status; } catch { return 0; } }, { timeout: 40000 }).toBe(200);
      return child;
    } catch (e) { child.kill(); throw e; }
  }
  async function stopApp(child: ReturnType<typeof spawn>) {
    if (child.exitCode !== null) return;
    await new Promise<void>(resolve => { child.once("exit", () => resolve()); child.kill(); });
  }
  let app = await startApp();
  let browser = await chromium.launchPersistentContext(profile, { headless: true });
  try {
    let page = await browser.newPage(); await page.route(/apinex\./, r => r.abort());
    await openMemory(page, `${origin}/lab`); await addGoal(page, "Understand diversification RESTART-SENTINEL");
    expect(await page.evaluate(k => sessionStorage.getItem(k), sessionKey)).toBeTruthy();
    expect(await page.evaluate(k => localStorage.getItem(k), legacyKey)).toBeNull();
    await browser.close(); await stopApp(app);
    app = await startApp(); browser = await chromium.launchPersistentContext(profile, { headless: true });
    page = await browser.newPage(); await page.route(/apinex\./, r => r.abort());
    await openMemory(page, `${origin}/lab`);
    await expect(page.getByRole("button", { name: "Enable Mentor memory" })).toBeVisible();
    await expect(page.locator(".mentor-memory")).not.toContainText("RESTART-SENTINEL");
    expect(await page.evaluate(k => sessionStorage.getItem(k), sessionKey)).toBeNull();
  } finally { await browser.close(); await stopApp(app); }
});

test("B02: another browser context cannot retrieve Alice's stored memory", async ({ page, browser, baseURL }) => {
  await openMemory(page); await addGoal(page, "ALICE-PRIVATE diversification");
  const other = await browser.newContext();
  try {
    const bob = await other.newPage(); await bob.route(/apinex\./, r => r.abort());
    await openMemory(bob, `${baseURL}/lab`);
    expect(await bob.evaluate(k => sessionStorage.getItem(k), sessionKey)).toBeNull();
    await ask(bob, "Recall ALICE-PRIVATE diversification");
    await expect(bob.locator(".mentor-answer").last()).not.toContainText("ALICE-PRIVATE");
  } finally { await other.close(); }
});

test("B03: a new tab starts without the previous tab's guest memory", async ({ page, context }) => {
  await openMemory(page); await addGoal(page, "ALICE-PRIVATE diversification");
  const bob = await context.newPage(); await openMemory(bob, "/lab");
  // Guest memory uses sessionStorage (per tab). Account-backed sync is required for intentional cross-tab continuity.
  await expect(bob.getByRole("button", { name: "Enable Mentor memory" })).toBeVisible();
  await expect(bob.locator(".mentor-memory")).not.toContainText("ALICE-PRIVATE");
});

test("B04: erase clears this tab session and cannot be resurrected after reload", async ({ page }) => {
  await openMemory(page); await addGoal(page, "ERASE-SENTINEL diversification");
  await page.getByRole("button", { name: "Erase all", exact: true }).click();
  await expect(page.getByRole("button", { name: "Enable Mentor memory" })).toBeVisible();
  expect(await page.evaluate(k => sessionStorage.getItem(k), sessionKey)).toBeNull();
  await ask(page, "What is a stock?");
  await page.reload();
  const toggle = page.getByRole("button", { name: "View context", exact: true });
  if (await toggle.isVisible()) await toggle.click();
  await expect(page.getByRole("button", { name: "Enable Mentor memory" })).toBeVisible();
  await expect(page.locator(".mentor-memory")).not.toContainText("ERASE-SENTINEL");
});

test("B05: a corrected goal survives reload and appears in teaching instead of the old goal", async ({ page }) => {
  await openMemory(page); await addGoal(page, "Avoid diversification");
  await page.getByRole("textbox", { name: "Correct goal", exact: true }).fill("Study diversification");
  await page.getByRole("button", { name: "Correct", exact: true }).click();
  await page.reload();
  const toggle = page.getByRole("button", { name: "View context", exact: true });
  if (await toggle.isVisible()) await toggle.click();
  await expect(page.locator(".mentor-memory-list")).toContainText("Study diversification");
  await expect(page.locator(".mentor-memory-list")).not.toContainText("Avoid diversification");
  await ask(page, "Explain diversification");
  await expect(page.locator(".mentor-answer").last().locator(".mentor-notes")).toContainText("Study diversification");
  await expect(page.locator(".mentor-answer").last().locator(".mentor-notes")).not.toContainText("Avoid diversification");
});

test("B06: newly recorded teaching memories are inspectable without reloading", async ({ page }) => {
  await openMemory(page); await page.getByRole("button", { name: "Enable Mentor memory" }).click();
  await ask(page, "What is a stock?");
  await expect(page.locator(".mentor-memory-list")).toContainText("Studied day-01");
});

test("B07: saved difficulty is reflected by the preference editor after reload", async ({ page }) => {
  await openMemory(page); await page.getByRole("button", { name: "Enable Mentor memory" }).click();
  await page.getByLabel("Difficulty preference", { exact: true }).selectOption("intermediate");
  await page.getByRole("button", { name: "Save preference" }).click();
  await page.reload();
  const toggle = page.getByRole("button", { name: "View context", exact: true });
  if (await toggle.isVisible()) await toggle.click();
  await expect(page.getByLabel("Difficulty preference", { exact: true })).toHaveValue("intermediate");
});
});

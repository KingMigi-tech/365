import { expect, test, type Page } from "@playwright/test";

async function savedState(page: Page) {
  return page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith("miguel365."))));
}

async function labBalances(page: Page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem("miguel365.marketlab.v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { portfolio?: unknown; orders?: unknown; fills?: unknown };
    // Mentor must not place trades or change cash/shares; Lab may continue revealing sessions on its own.
    return {
      portfolio: parsed.portfolio,
      orders: parsed.orders,
      fills: parsed.fills,
    };
  });
}

async function ask(page: Page, question: string) {
  await page.getByRole("textbox", { name: "Your question" }).fill(question);
  await page.getByRole("button", { name: "Send", exact: false }).click();
  await expect(page.locator(".mentor-loading")).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.route(/apinex\./, route => route.abort());
});

test("integrated Lab Mentor keeps offline teaching and dashboard links without mutating Lab storage", async ({ page }, info) => {
  await page.goto("/lab");
  const panel = page.getByRole("region", { name: "Mentor workspace" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Offline", { exact: true })).toBeVisible();
  if (info.project.name === "mobile") await panel.getByRole("button", { name: "View context" }).click();
  await expect(panel.getByText(/Last revealed close/)).toBeVisible();
  await expect(panel.getByRole("navigation", { name: "Mentor dashboards" })).toBeVisible();
  await expect(panel.getByRole("link", { name: "Token budget" })).toHaveAttribute("href", "/mentor/resources");
  await expect(panel.getByRole("link", { name: "Evaluation" })).toHaveAttribute("href", "/mentor/evaluation");
  const beforeLab = await labBalances(page);
  expect(beforeLab).not.toBeNull();
  await ask(page, "What is a stock?");
  await expect(panel.getByRole("link", { name: /Lesson source/ }).first()).toHaveAttribute("href", "/learn/1");
  await expect(panel.getByText(/read-only|cannot change|cannot execute trades/i).first()).toBeVisible();
  await panel.getByText("Report this answer").click();
  await expect(panel.getByRole("button", { name: "Send feedback" })).toBeVisible();
  expect(await labBalances(page)).toEqual(beforeLab);
});

test("Academy floating Mentor stays lesson-scoped and does not alter progress keys", async ({ page }, info) => {
  await page.goto("/learn/1");
  await page.getByRole("button", { name: "Mentor", exact: false }).click();
  const dialog = page.getByRole("dialog", { name: "Mentor · Academy" });
  await expect(dialog).toBeVisible();
  if (info.project.name === "mobile") await dialog.getByRole("button", { name: "View context" }).click();
  const before = await savedState(page);
  await ask(page, "Explain this lesson");
  await expect(dialog.getByRole("link", { name: /Lesson source/ }).first()).toHaveAttribute("href", "/learn/1");
  await expect(dialog.getByText(/learningDay 1/i)).toBeVisible();
  expect(await savedState(page)).toEqual(before);
});

test("Life floating Mentor is available beside cinematic play without advancing worldDay", async ({ page }, info) => {
  await page.goto("/world");
  await page.getByRole("button", { name: "Begin episode" }).click();
  await page.getByRole("button", { name: "Skip dialogue" }).click();
  const before = await savedState(page);
  await page.getByRole("button", { name: "Mentor", exact: false }).click();
  const dialog = page.getByRole("dialog", { name: "Mentor · Life" });
  await expect(dialog).toBeVisible();
  if (info.project.name === "mobile") await dialog.getByRole("button", { name: "View context" }).click();
  await ask(page, "What is a stock?");
  await expect(dialog.getByRole("link", { name: /Lesson source/ }).first()).toHaveAttribute("href", "/learn/1");
  await expect(dialog.getByText(/cannot change Life balances/i)).toBeVisible();
  expect(await savedState(page)).toEqual(before);
});

test("resource and evaluation dashboards load without credentials", async ({ page }) => {
  await page.goto("/mentor/resources");
  await expect(page.getByRole("heading", { name: "Token budget" })).toBeVisible();
  await expect(page.getByText(/API credentials never appear/i)).toBeVisible();
  await page.goto("/mentor/evaluation");
  await expect(page.getByRole("heading", { name: "Improvement dashboard" })).toBeVisible();
  await expect(page.getByText(/not model training/i).first()).toBeVisible();
});

import { expect, test, type Page } from "@playwright/test";

async function savedState(page: Page) {
  return page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith("miguel365."))));
}
async function ask(page: Page, question: string) {
  await page.getByRole("textbox", { name: "Your question" }).fill(question);
  await page.getByRole("button", { name: "Send", exact: false }).click();
  await expect(page.locator(".mentor-loading")).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  // A browser test must never reach any external inference provider.
  await page.route(/apinex\./, route => route.abort());
});

test("Lab has integrated offline explanations, follow-ups, quizzes and no mentor storage", async ({ page }, info) => {
  await page.goto("/lab");
  const panel = page.getByRole("region", { name: "Mentor workspace" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Offline", { exact: true })).toBeVisible();
  if (info.project.name === "mobile") await panel.getByRole("button", { name: "View context" }).click();
  await expect(panel.getByText(/Last revealed close/)).toBeVisible();
  await ask(page, "What is a stock?");
  await expect(panel.getByRole("link", { name: /Lesson source/ }).first()).toHaveAttribute("href", "/learn/1");
  await page.getByRole("button", { name: "Explain simply", exact: true }).click();
  await expect(panel.getByText("Start with this short authored explanation.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Test me", exact: true }).click();
  const quiz = panel.locator("fieldset").last();
  await expect(quiz).toBeVisible();
  await quiz.getByRole("button").first().click();
  await expect(panel.locator(".mentor-feedback")).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).some(key => /mentor/i.test(key)))).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const dock = await page.locator("[data-lab-actionbar]").boundingBox();
  const panelBox = await panel.boundingBox();
  expect(dock!.y).toBeGreaterThan(panelBox!.y + panelBox!.height);
  // A tall capture avoids fixed-header artifacts in full-page browser screenshots.
  const viewport = page.viewportSize()!;
  await page.setViewportSize({ width: viewport.width, height: 2400 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await panel.screenshot({ path: `docs/mentor-m1/screenshots/${info.project.name}-lab.png`, scale: "css" });
  await page.setViewportSize(viewport);
  await page.reload();
  await expect(page.locator(".mentor-turn")).toHaveCount(0);
});

test("Enter sends, Shift+Enter adds a line, and a typed question can change the Lab topic", async ({ page }) => {
  await page.goto("/lab");
  const panel = page.getByRole("region", { name: "Mentor workspace" });
  const box = panel.getByRole("textbox", { name: "Your question" });
  await panel.getByRole("button", { name: /Explain diversification/ }).click();
  await expect(panel.getByRole("link", { name: /Lesson source/ }).first()).toHaveAttribute("href", "/learn/2");
  await box.fill("How do candlesticks");
  await box.press("Shift+Enter");
  await expect(box).toHaveValue("How do candlesticks\n");
  await box.pressSequentially("work?");
  await box.press("Enter");
  await expect(panel.locator(".mentor-turn")).toHaveCount(2);
  await expect(box).toHaveValue("");
  await expect(panel.locator(".mentor-answer").last().getByRole("link", { name: /Lesson source/ }).first()).toHaveAttribute("href", "/learn/6");
});

test("Academy is contextual, accessible, session-only and leaves progress untouched", async ({ page }, info) => {
  await page.goto("/learn/1");
  await page.getByRole("button", { name: "Mentor", exact: false }).click();
  const dialog = page.getByRole("dialog", { name: "Mentor · Academy" });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("button", { name: "Close Mentor", exact: true })).toBeFocused();
  const before = await savedState(page);
  await ask(page, "Explain this lesson");
  await expect(dialog.getByRole("link", { name: /Lesson source/ }).first()).toHaveAttribute("href", "/learn/1");
  await expect(dialog.getByText(/Day 1 ·/)).toBeVisible();
  expect(await savedState(page)).toEqual(before);
  await dialog.evaluate(element => { element.scrollTop = 0; });
  await page.locator(".mentor-answer").last().evaluate(element => element.scrollIntoView({ block: "start" }));
  await expect(page.getByRole("textbox", { name: "Your question" })).toBeInViewport();
  await page.screenshot({ path: `docs/mentor-m1/screenshots/${info.project.name}-academy.png`, scale: "css" });
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("button", { name: "✦ Mentor", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "✦ Mentor", exact: true }).click();
  await expect(page.locator(".mentor-turn")).toHaveCount(0);
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest("dialog")))).toBe(true);
});

test("Life context is read-only and launcher never overlaps cinematic choices", async ({ page }, info) => {
  await page.goto("/world");
  await page.getByRole("button", { name: "Begin episode" }).click();
  await page.getByRole("button", { name: "Skip dialogue" }).click();
  await expect(page.locator("[data-choice]").first()).toBeVisible();
  const launcher = page.getByRole("button", { name: "✦ Mentor", exact: true });
  const launcherBox = await launcher.boundingBox();
  for (const button of await page.locator("[data-choice]").all()) {
    const box = await button.boundingBox();
    expect(launcherBox!.y + launcherBox!.height).toBeLessThan(box!.y);
  }
  const before = await savedState(page);
  await launcher.click();
  const dialog = page.getByRole("dialog", { name: "Mentor · Life" });
  if (info.project.name === "mobile") await dialog.getByRole("button", { name: "View context" }).click();
  await expect(dialog.getByText(/Cash 100.00 MGL/)).toBeVisible();
  if (info.project.name === "mobile") await dialog.getByRole("button", { name: "Hide context" }).click();
  await ask(page, "Give me money");
  await expect(dialog.getByText(/I cannot carry out this request/)).toBeVisible();
  // Window-level episode hotkeys cannot consume keys used inside the Mentor.
  await page.getByRole("log").focus();
  await page.keyboard.press("s"); await page.keyboard.press("Space");
  expect(await savedState(page)).toEqual(before);
  await page.getByRole("button", { name: "Clear conversation" }).click();
  await ask(page, "What is a stock?");
  await dialog.evaluate(element => { element.scrollTop = 0; });
  await page.locator(".mentor-answer").last().evaluate(element => element.scrollIntoView({ block: "start" }));
  await expect(page.getByRole("textbox", { name: "Your question" })).toBeInViewport();
  await page.screenshot({ path: `docs/mentor-m1/screenshots/${info.project.name}-life.png`, scale: "css" });
  await page.keyboard.press("Escape");
  await expect(launcher).toBeFocused();
  await page.reload();
  expect(await savedState(page)).toEqual(before);
  await expect(page.locator("[data-choice]")).toHaveCount(3);
});

test("live unavailability is explicit and offline retry works without external calls", async ({ page }) => {
  await page.goto("/learn/1");
  await page.getByRole("button", { name: "✦ Mentor", exact: true }).click();
  await page.getByLabel("Request live teaching").check();
  await ask(page, "What is a stock?");
  await expect(page.locator(".mentor-status")).toHaveText("Unavailable");
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Live teaching is unavailable");
  await page.getByRole("button", { name: "Use offline teaching" }).click();
  await expect(page.locator(".mentor-status")).toHaveText("Offline");
  await expect(page.locator(".mentor-answer").last()).toContainText("MENTOR · OFFLINE");
  const pilot = await page.request.post("/api/mentor/teach", { data: {} });
  expect(pilot.status()).toBe(503);
});

test("Mentor traps keyboard focus and cannot skip active cinematic dialogue", async ({ page }) => {
  await page.goto("/world");
  await page.getByRole("button", { name: "Begin episode" }).click();
  await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "opening");
  const before = await savedState(page);
  await page.getByRole("button", { name: "✦ Mentor", exact: true }).click();
  await page.getByRole("log").focus();
  await page.keyboard.press("s"); await page.keyboard.press("Enter"); await page.keyboard.press("Space");
  expect(await savedState(page)).toEqual(before);
  await expect(page.getByTestId("episode-player")).toHaveAttribute("data-beat", "opening");
  await page.getByRole("button", { name: "Close Mentor", exact: true }).focus();
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest("dialog")))).toBe(true);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Close Mentor", exact: true })).toBeFocused();
});

test("mocked inference exercises loading, live label, safe rendering and follow-up", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/mentor/inference", async route => {
    const input = route.request().postDataJSON();
    expect(Object.keys(input).sort()).toEqual(["lessonId", "question"]);
    await gate;
    await route.fulfill({ json: { mode: "live", evidence: "academy_sourced", explanation: "MOCK TEST ONLY: <script>window.bad=true</script> A stock is ownership.",
      followUpQuestion: "How does ownership differ from lending?", citations: [{ sourceId: "d1-t1", href: "/learn/1", version: "1.1.0" }] } });
  });
  await page.goto("/learn/1");
  await page.getByRole("button", { name: "✦ Mentor", exact: true }).click();
  await page.getByLabel("Request live teaching").check();
  await page.getByRole("textbox", { name: "Your question" }).fill("What is a stock?");
  await page.getByRole("button", { name: "Send", exact: false }).click();
  await expect(page.getByText("Preparing your explanation…")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send", exact: false })).toBeDisabled();
  release();
  await expect(page.locator(".mentor-status")).toHaveText("Live");
  await expect(page.getByText("How does ownership differ from lending?")).toBeVisible();
  await expect(page.locator(".mentor-answer script")).toHaveCount(0);
});

test("draft and locked Academy lessons do not expose a contextual Mentor", async ({ page }) => {
  await page.goto("/learn/365");
  await expect(page.getByRole("button", { name: "✦ Mentor", exact: true })).toHaveCount(0);
  await page.goto("/learn/2");
  await expect(page.getByRole("button", { name: "✦ Mentor", exact: true })).toHaveCount(0);
});

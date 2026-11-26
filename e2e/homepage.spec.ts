import { expect, test } from "@playwright/test";
import { applyLifeAction, withActiveEvent } from "../src/domain/life/engine";
import { createInitialLifeState } from "../src/domain/life/scenarios";

test.describe("Cinematic homepage", () => {
  test("hero, preview copy, and primary routes", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /The Last Hundred/i })).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Play Episode 01|Resume Episode 01|Continue your life/i }).first(),
    ).toBeVisible();
    await expect(page.getByText(/Story previews/i)).toBeVisible();
    await expect(page.getByText(/These cards are previews only/i)).toBeVisible();
    await expect(page.getByText("Preview", { exact: true }).first()).toBeVisible();

    await page.getByRole("link", { name: /Saved lives/i }).first().click();
    await expect(page).toHaveURL(/\/world\/records/);

    await page.goto("/");
    await page.getByRole("link", { name: /Open Market Lab/i }).click();
    await expect(page).toHaveURL(/\/lab/);

    await page.goto("/");
    await page.getByRole("link", { name: /View progress/i }).click();
    await expect(page).toHaveURL(/\/progress/);

    await page.goto("/");
    await page
      .getByRole("link", { name: /Start today's lesson|Continue learning|Explore Academy/i })
      .click();
    await expect(page).toHaveURL(/\/(learn\/\d+|progress)/);

    await page.goto("/");
    await page
      .getByRole("link", { name: /Play Episode 01|Resume Episode 01|Continue your life/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/world/);
  });

  test("academy and life saves survive homepage refresh", async ({ page }) => {
    const life = applyLifeAction(
      withActiveEvent(createInitialLifeState({ scenarioId: "connected_lives", seed: 42 })),
      { type: "choose", choiceId: "a01_keep_phone", requestId: "home-e2e-phone" },
    );

    await page.goto("/");
    await page.evaluate((payload) => {
      const now = new Date().toISOString();
      localStorage.setItem(
        "miguel365.v1",
        JSON.stringify({
          version: 1,
          profile: {
            id: "home_e2e",
            challengeStartDate: now.slice(0, 10),
            createdAt: now,
            timezone: "UTC",
          },
          dayProgress: {
            "1": {
              day: 1,
              status: "completed",
              completedTeachSteps: ["d1-t1"],
              practiceCompleted: true,
              quizScore: 3,
              quizPassed: true,
              reflectionText: "ok",
              reflectionSaved: true,
              completedAt: now,
              updatedAt: now,
              xpAwarded: { teach: true, practice: true, quiz_pass: true, reflect: true },
            },
          },
          learningJournal: [],
          productFeedback: [],
          streak: { current: 2, longest: 2, lastActiveDate: now.slice(0, 10) },
          xp: 40,
        }),
      );
      localStorage.setItem("miguel365.world.v1", JSON.stringify(payload));
    }, life);

    await page.reload();
    await expect(page.getByRole("heading", { name: /The Last Hundred/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Resume Episode 01/i }).first()).toBeVisible();
    await expect(page.getByText(/1 of 365 lessons completed/i)).toBeVisible();
    await expect(page.getByText(/40 XP/i)).toBeVisible();
    await expect(page.getByText(/Your Connected Lives save is preserved/i)).toBeVisible();

    const before = await page.evaluate(() => ({
      academy: localStorage.getItem("miguel365.v1"),
      world: localStorage.getItem("miguel365.world.v1"),
    }));
    await page.reload();
    const after = await page.evaluate(() => ({
      academy: localStorage.getItem("miguel365.v1"),
      world: localStorage.getItem("miguel365.world.v1"),
    }));
    expect(after.academy).toBe(before.academy);
    expect(after.world).toBe(before.world);
  });
});

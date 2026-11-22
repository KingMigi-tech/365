import { expect, type Page } from "@playwright/test";

export async function resetGuestStorage(page: Page) {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.removeItem("miguel365.v1");
    localStorage.removeItem("miguel365.v1.corrupt");
  });
  await page.reload();
}

export async function seedCompletedDays(page: Page, days: number[]) {
  await resetGuestStorage(page);
  await page.evaluate((completed) => {
    const now = new Date().toISOString();
    const dayProgress: Record<string, unknown> = {};
    for (const day of completed) {
      dayProgress[String(day)] = {
        day,
        status: "completed",
        completedTeachSteps: [`d${day}-t1`, `d${day}-t2`, `d${day}-t3`],
        practiceCompleted: true,
        quizScore: 3,
        quizPassed: true,
        reflectionText: `Completed day ${day} in e2e`,
        reflectionSaved: true,
        completedAt: now,
        updatedAt: now,
        xpAwarded: { teach: true, practice: true, quiz_pass: true, reflect: true },
      };
    }
    const next = Math.max(0, ...completed) + 1;
    if (next <= 365) {
      dayProgress[String(next)] = {
        day: next,
        status: "available",
        completedTeachSteps: [],
        practiceCompleted: false,
        quizScore: null,
        quizPassed: false,
        reflectionText: null,
        reflectionSaved: false,
        completedAt: null,
        updatedAt: now,
        xpAwarded: {},
      };
    }
    localStorage.setItem(
      "miguel365.v1",
      JSON.stringify({
        version: 1,
        profile: {
          id: "e2e_guest",
          challengeStartDate: now.slice(0, 10),
          createdAt: now,
          timezone: "UTC",
        },
        dayProgress,
        learningJournal: [],
        productFeedback: [],
        streak: {
          current: completed.length,
          longest: completed.length,
          lastActiveDate: now.slice(0, 10),
        },
        xp: completed.length * 20,
      }),
    );
  }, days);
  await page.reload();
}

export async function completeTeachSteps(page: Page, count: number) {
  for (let i = 0; i < count; i++) {
    const before = await page.locator("article h2").first().textContent();
    await page.getByRole("button", { name: /^Mark understood$/i }).click({ force: true });
    if (i < count - 1) {
      await expect(page.locator("article h2").first()).not.toHaveText(before ?? "", {
        timeout: 10_000,
      });
    } else {
      await expect(page.getByRole("button", { name: /Mark practice complete/i })).toBeVisible({
        timeout: 10_000,
      });
    }
  }
}

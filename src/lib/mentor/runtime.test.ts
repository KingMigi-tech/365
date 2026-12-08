import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: async () => {
    throw new Error("no worker");
  },
}));
import { composeSecureRuntimeForTests } from "./runtime.server";
import { signMentorSession } from "./session.server";

describe("secure production runtime composition", () => {
  const secret = "t".repeat(32);

  it("stays unavailable without kill-switch clear, rollout, pricing, secret and durable quota", () => {
    expect(
      composeSecureRuntimeForTests({
        MENTOR_BROWSER_ENABLED: "true",
        MENTOR_KILL_SWITCH: "true",
        MENTOR_PUBLIC_ORIGIN: "https://journey.test",
        MENTOR_SESSION_SECRET: secret,
        MENTOR_ROLLOUT_SUBJECTS: "learner-1",
        MENTOR_APPROVED_LESSONS: "day-01",
        APINEX_API_KEY: "mock-key",
        APINEX_MODEL: "free/deepseek-v4.1-flash",
        APINEX_INPUT_PRICE_MICRO_USD_PER_M: "0",
        APINEX_OUTPUT_PRICE_MICRO_USD_PER_M: "0",
        MENTOR_GLOBAL_DAILY_MICRO_USD: "1000",
      }),
    ).toBeNull();

    expect(
      composeSecureRuntimeForTests({
        MENTOR_BROWSER_ENABLED: "true",
        MENTOR_PUBLIC_ORIGIN: "https://journey.test",
        MENTOR_SESSION_SECRET: secret,
        MENTOR_ROLLOUT_SUBJECTS: "learner-1",
        MENTOR_APPROVED_LESSONS: "day-01",
        APINEX_API_KEY: "mock-key",
        APINEX_MODEL: "free/deepseek-v4.1-flash",
        APINEX_INPUT_PRICE_MICRO_USD_PER_M: "0",
        APINEX_OUTPUT_PRICE_MICRO_USD_PER_M: "0",
        MENTOR_GLOBAL_DAILY_MICRO_USD: "1000",
      }),
    ).toBeNull();
  });

  it("wires auth, allowlists and durable quota when all activation gates are present", async () => {
    const reserve = vi.fn(async () => true);
    const deps = composeSecureRuntimeForTests({
      MENTOR_BROWSER_ENABLED: "true",
      MENTOR_KILL_SWITCH: "false",
      MENTOR_PUBLIC_ORIGIN: "https://journey.test",
      MENTOR_SESSION_SECRET: secret,
      MENTOR_ROLLOUT_SUBJECTS: "learner-1",
      MENTOR_APPROVED_LESSONS: "day-01",
      MENTOR_GENERAL_ENABLED: "true",
      APINEX_API_KEY: "mock-key",
      APINEX_MODEL: "free/deepseek-v4.1-flash",
      APINEX_INPUT_PRICE_MICRO_USD_PER_M: "100",
      APINEX_OUTPUT_PRICE_MICRO_USD_PER_M: "300",
      MENTOR_GLOBAL_DAILY_MICRO_USD: "5000",
      // Mirrors the real DurableObjectNamespace contract: get() requires an id from idFromName().
      MENTOR_QUOTA: { idFromName: (name: string) => ({ name }), get: (id: never) => { expect(id).toEqual({ name: "mentor-quota" }); return { reserve }; } },
    });
    expect(deps?.enabled).toBe(true);
    const token = signMentorSession(secret, "learner-1", 3600);
    const authed = await deps!.authenticate(
      new Request("https://journey.test", {
        headers: { cookie: `journey_mentor_session=${encodeURIComponent(token)}` },
      }),
    );
    expect(authed).toEqual({ id: "learner-1" });
    expect(await deps!.authorize({ id: "learner-1" }, "day-01")).toBe(true);
    expect(await deps!.authorize({ id: "learner-1" }, null)).toBe(true);
    expect(await deps!.authorize({ id: "other" }, "day-01")).toBe(false);
    expect(deps!.estimatedMicroUsd).toBeGreaterThan(0);
  });
});

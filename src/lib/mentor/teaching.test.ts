import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createTeachingHandler } from "./teaching.server";

const env = { NODE_ENV: "test", MENTOR_LIVE_ENABLED: "true", MENTOR_TEST_TOKEN: "t".repeat(32),
  APINEX_API_KEY: "mock-secret-key", APINEX_MODEL: "free/deepseek-v4.1-flash", APINEX_FREE_CONFIRMED: "true",
  MENTOR_APPROVED_LESSONS: "day-01", MENTOR_MAX_REQUESTS: "1" };
function request(body: unknown = { lessonId: "day-01", question: "What is a stock?" }, token = env.MENTOR_TEST_TOKEN) {
  return new Request("http://localhost/api/mentor/teach", { method: "POST", headers: {
    authorization: `Bearer ${token}`, "content-type": "application/json",
  }, body: JSON.stringify(body) });
}
const answer = { explanation: "A share is a small ownership stake in a company.", followUpQuestion: "How is owning a share different from buying a phone?", sourceIds: ["d1-t1"] };
const wire = (value: unknown = answer) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(value) } }], usage: { prompt_tokens: 100, completion_tokens: 40 } }));
describe("local live teaching endpoint (mocked network only)", () => {
  it("generates cited teaching and follow-up, consumes one attempt, and never returns credentials", async () => {
    const transport = vi.fn<typeof fetch>().mockResolvedValue(wire());
    const handle = createTeachingHandler({ env: () => env, transport });
    const response = await handle(request());
    const result = await response.json();
    expect(result.mode).toBe("generated");
    expect(result.followUpQuestion).toBe(answer.followUpQuestion);
    expect(result.citations[0].href).toBe("/learn/1");
    expect(result.usage.inputTokens).toBe(100);
    expect(JSON.stringify(result)).not.toContain(env.APINEX_API_KEY);
    expect(transport.mock.calls[0][1]?.body).not.toContain(env.APINEX_API_KEY);
    expect((await handle(request())).status).toBe(429);
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it.each([
    { NODE_ENV: "production" }, { MENTOR_LIVE_ENABLED: "false" }, { APINEX_API_KEY: "" },
    { APINEX_MODEL: "deepseek-v4.1-flash" }, { APINEX_FREE_CONFIRMED: "false" },
  ])("blocks unsafe configuration %# without network", async change => {
    const transport = vi.fn<typeof fetch>();
    expect((await createTeachingHandler({ env: () => ({ ...env, ...change }), transport })(request())).status).toBe(503);
    expect(transport).not.toHaveBeenCalled();
  });
  it("rejects unauthorized, browser-origin, oversized and unsupported requests", async () => {
    const transport = vi.fn<typeof fetch>();
    const handle = createTeachingHandler({ env: () => env, transport });
    expect((await handle(request(undefined, "wrong"))).status).toBe(401);
    const browser = request(); browser.headers.set("origin", "http://localhost");
    expect((await handle(browser)).status).toBe(403);
    expect((await handle(request({ lessonId: "day-01", question: "x".repeat(5000) }))).status).toBe(400);
    expect((await handle(request({ lessonId: "day-02", question: "ETF" }))).status).toBe(422);
    expect(transport).not.toHaveBeenCalled();
  });
  it.each([new Response("private upstream error", { status: 429 }), wire({ ...answer, sourceIds: ["fake"] }), wire({ ...answer, explanation: env.APINEX_API_KEY })])("falls back without leaking upstream data %#", async response => {
    const transport = vi.fn<typeof fetch>().mockResolvedValue(response);
    const result = await (await createTeachingHandler({ env: () => env, transport })(request())).json();
    expect(result.mode).toBe("offline_fallback");
    expect(result.usage).toBeNull();
    expect(JSON.stringify(result)).not.toContain(env.APINEX_API_KEY);
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("times out a hung provider without retrying", async () => {
    vi.useFakeTimers();
    try {
      const transport = vi.fn<typeof fetch>().mockImplementation(() => new Promise(() => {}));
      const pending = createTeachingHandler({ env: () => env, transport })(request());
      await vi.advanceTimersByTimeAsync(16000);
      expect((await (await pending).json()).mode).toBe("offline_fallback");
      expect(transport).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });
});

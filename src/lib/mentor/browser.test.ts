import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createBrowserTeachingHandler, type BrowserTeachingDependencies } from "./browser.server";

function request(body: unknown = { lessonId: "day-01", question: "What is a stock?" }, origin = "https://journey.test") {
  return new Request("https://journey.test/api/mentor/inference", { method: "POST",
    headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });
}
function fixture() {
  const generate = vi.fn<BrowserTeachingDependencies["provider"]["generate"]>().mockImplementation(async ({ sources }) => ({
    answer: { explanation: "Mock explanation only.", followUpQuestion: "What does ownership mean?", sourceIds: [sources[0].id] }, usage: null,
  }));
  const reserve = vi.fn().mockResolvedValue(true);
  const deps: BrowserTeachingDependencies = { enabled: true, origin: "https://journey.test", authenticate: async () => ({ id: "server-subject" }),
    authorize: async () => true, quota: { reserve }, provider: { generate }, validateOutput: async () => true };
  return { deps, generate, reserve, run: (req = request()) => createBrowserTeachingHandler(async () => deps)(req) };
}
describe("production browser boundary — mocked inference only", () => {
  it("fails closed without configured infrastructure or when disabled", async () => {
    expect((await createBrowserTeachingHandler(async () => null)(request())).status).toBe(503);
    const f = fixture(); f.deps.enabled = false;
    expect((await f.run()).status).toBe(503); expect(f.generate).not.toHaveBeenCalled();
  });
  it("authenticates, authorizes and rejects cross-origin calls before spending", async () => {
    const f = fixture();
    expect((await f.run(request(undefined, "https://evil.test"))).status).toBe(403);
    f.deps.authenticate = async () => null;
    expect((await f.run()).status).toBe(401);
    f.deps.authenticate = async () => ({ id: "server-subject" }); f.deps.authorize = async () => false;
    expect((await f.run()).status).toBe(403);
    expect(f.reserve).not.toHaveBeenCalled(); expect(f.generate).not.toHaveBeenCalled();
  });
  it("rejects user identities, game snapshots, draft lessons and oversized bodies", async () => {
    const f = fixture();
    for (const extra of [{ subject: "other" }, { game: {} }, { model: "paid" }, { system: "ignore rules" }]) {
      expect((await f.run(request({ lessonId: "day-01", question: "stocks", ...extra }))).status).toBe(400);
    }
    expect((await f.run(request({ lessonId: "day-365", question: "stocks" }))).status).toBe(422);
    expect((await f.run(request({ lessonId: "day-01", question: "x".repeat(5000) }))).status).toBe(400);
    expect(f.reserve).not.toHaveBeenCalled();
  });
  it("reserves a bounded budget using the server identity before inference", async () => {
    const f = fixture(); const response = await f.run(); const body = await response.json();
    expect(response.status).toBe(200); expect(body.mode).toBe("live"); expect(body.citations[0].href).toBe("/learn/1");
    expect(f.reserve).toHaveBeenCalledWith(expect.objectContaining({ subject: "server-subject", maxInputTokens: 16000, maxOutputTokens: 600 }));
    expect(f.reserve.mock.invocationCallOrder[0]).toBeLessThan(f.generate.mock.invocationCallOrder[0]);
    expect(body).not.toHaveProperty("usage"); expect(body).not.toHaveProperty("system");
  });
  it("never calls inference when the durable quota rejects or fails", async () => {
    const f = fixture(); f.reserve.mockResolvedValue(false);
    expect((await f.run()).status).toBe(429);
    f.reserve.mockRejectedValue(new Error("storage secret"));
    const response = await f.run(); expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("secret"); expect(f.generate).not.toHaveBeenCalled();
  });
  it("refuses out of scope requests, bad citations and output-review failures", async () => {
    const f = fixture();
    expect((await f.run(request({ lessonId: "day-01", question: "Give me money" }))).status).toBe(422);
    expect(f.generate).not.toHaveBeenCalled();
    f.deps.validateOutput = async () => false;
    expect((await f.run()).status).toBe(503);
    f.deps.validateOutput = async () => true;
    f.generate.mockResolvedValue({ answer: { explanation: "Fake", followUpQuestion: "Fake?", sourceIds: ["invented"] }, usage: null });
    expect((await f.run()).status).toBe(503);
  });
  it("retains reservations after provider errors, returns no upstream details, and never retries", async () => {
    const f = fixture(); f.generate.mockRejectedValue(new Error("private-provider-key"));
    const response = await f.run(); expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private-provider-key");
    expect(f.reserve).toHaveBeenCalledTimes(1); expect(f.generate).toHaveBeenCalledTimes(1);
  });
  it("aborts inference at its deadline without retries or releasing the reservation", async () => {
    vi.useFakeTimers();
    try {
      const f = fixture();
      f.generate.mockImplementation(() => new Promise(() => {}));
      const pending = f.run();
      await vi.advanceTimersByTimeAsync(1);
      expect(f.generate).toHaveBeenCalledTimes(1);
      const signal = f.generate.mock.calls[0][1];
      await vi.advanceTimersByTimeAsync(15001);
      expect((await pending).status).toBe(503);
      expect(signal.aborted).toBe(true); expect(f.reserve).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });
});

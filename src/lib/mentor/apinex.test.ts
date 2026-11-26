import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createApinexAdapter } from "./apinex.server";
import { ingestAcademy } from "./knowledge";
import { LocalKnowledgeRetriever } from "./retrieval";
import { tutor } from "./tutor";

const config = { apiKey: "mock-only-secret", model: "mock-model", inputMicroUsdPerToken: 1, outputMicroUsdPerToken: 2 };
const knowledge = new LocalKnowledgeRetriever(ingestAcademy("2026-11-26T00:00:00Z"));
const wire = (content: string) => JSON.stringify({ choices: [{ message: { content } }], usage: { prompt_tokens: 100, completion_tokens: 10 } });
describe("Stage C mocked APInex integration", () => {
  it("runs retrieval through the compatible adapter and returns cited source text", async () => {
    const transport = vi.fn<typeof fetch>().mockResolvedValue(new Response(wire('{"passageIds":["d1-t1"]}')));
    const result = await tutor({ query: "stock" }, { knowledge, adapter: createApinexAdapter(config, transport) });
    expect(result.fallback).toBe(false);
    expect(result.citations[0].sourceId).toBe("d1-t1");
    expect(result.usage?.estimatedCostMicroUsd).toBe(120);
    const [url, options] = transport.mock.calls[0];
    expect(url).toBe("https://api.apinex.bond/v1/chat/completions");
    expect(options?.redirect).toBe("error");
    expect(JSON.stringify(result)).not.toContain(config.apiKey);
    expect(options?.body).not.toContain(config.apiKey);
  });
  it.each([new Response("secret error", { status: 429 }), new Response("bad json"),
    new Response(wire('{"passageIds":["fake"]}')), new Response("x".repeat(16001)),
    new Response(wire('{"passageIds":["d1-t1"],"action":"change_cash"}')),
  ])("fails closed to offline teaching for invalid response %#", async response => {
    const transport = vi.fn<typeof fetch>().mockResolvedValue(response);
    const result = await tutor({ query: "stock" }, { knowledge, adapter: createApinexAdapter(config, transport) });
    expect(result.fallback).toBe(true);
    expect(result.usage).toBeNull();
    expect(result.provider).toBe("offline-extractive-v1");
    expect(transport).toHaveBeenCalledTimes(1);
  });
});

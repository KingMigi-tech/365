import { describe, expect, it } from "vitest";
import { createTokenBudgetManager } from "../budget/manager";
import { createMockResearchProvider } from "../research/mock-provider";
import { createResearchOrchestrator } from "../research/orchestrator";
import { createShortTermContext } from "../memory/service";
import { createMentorService } from "./service";
import { DEFAULT_MENTOR_FEATURE_FLAGS } from "./flags";

const context = { area: "lab" as const, identity: "final-review", title: "Review", facts: [] };
const request = (query: string) => ({ query, cursor: 0, locale: "en" as const });

// Release gates remain skipped after the independent run; see the audit report.
describe("final integration acceptance gates", () => {
  it("carries verified web citations into the user-visible Mentor reply", async () => {
    const research = createResearchOrchestrator({
      provider: createMockResearchProvider([{
        url: "https://www.sec.gov/news/press-release/2024-62",
        title: "SEC T+1 settlement rule",
        excerpt: "The SEC T+1 settlement rule requires most securities transactions to settle one business day after trade date.",
        publishedAt: "2024-05-28T00:00:00.000Z",
      }]),
      budget: createTokenBudgetManager({ researchEnabled: true }),
      enabled: true,
      tokenEstimate: 100,
    });
    const service = createMentorService({ ...DEFAULT_MENTOR_FEATURE_FLAGS, memory: false, webResearch: true });
    const result = await service.ask({ request: request("What is the current SEC T+1 settlement rule?"), context, research });
    expect(result.mode).toBe("web_research");
    expect(result.reply.status).toBe("grounded");
    expect(result.reply.citations.length).toBeGreaterThan(0);
  });

  it("master-off does not answer or update conversation context", async () => {
    const shortTerm = createShortTermContext();
    const service = createMentorService({ ...DEFAULT_MENTOR_FEATURE_FLAGS, mentorEnabled: false });
    const result = await service.ask({ request: request("What is a stock?"), context, shortTerm });
    expect(result.mode).toBe("disabled");
    expect(result.reply.status).not.toBe("grounded");
    expect(shortTerm.list()).toEqual([]);
  });

  it("knowledge-off does not retrieve and cite Academy content", async () => {
    const service = createMentorService({ ...DEFAULT_MENTOR_FEATURE_FLAGS, knowledgeRetrieval: false });
    const result = await service.ask({ request: request("What is a stock?"), context });
    expect(result.reply.status).not.toBe("grounded");
    expect(result.reply.citations).toEqual([]);
  });
});

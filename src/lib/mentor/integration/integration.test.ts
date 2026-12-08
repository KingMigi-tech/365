import { describe, expect, it } from "vitest";
import { createInitialLabState } from "@/lib/market-lab/engine";
import { DEFAULT_SCENARIO } from "@/lib/market-lab/fixtures";
import { createInitialLifeState } from "@/domain/life/scenarios";
import { labMentorContext, lifeMentorContext } from "../product-context";
import {
  DEFAULT_MENTOR_FEATURE_FLAGS,
  assertMentorServiceIsReadOnly,
  createMentorService,
  mentorFeatureFlagsFromEnv,
} from "./index";

describe("M9.7 unified Mentor integration", () => {
  it("exposes only read-only service keys and never mutates Lab or Life state", async () => {
    const service = createMentorService(DEFAULT_MENTOR_FEATURE_FLAGS);
    assertMentorServiceIsReadOnly(Object.keys(service));
    assertMentorServiceIsReadOnly(Object.keys(service.links));

    const lab = createInitialLabState(DEFAULT_SCENARIO);
    const life = createInitialLifeState({ scenarioId: "connected_lives", seed: 365, displayName: "PRIVATE" });
    const labBefore = JSON.stringify(lab);
    const lifeBefore = JSON.stringify(life);

    const labContext = labMentorContext(lab);
    const lifeContext = lifeMentorContext(life);
    expect(labContext.facts.some(fact => /cannot execute trades/i.test(fact))).toBe(true);
    expect(lifeContext.facts.some(fact => /worldDay/i.test(fact))).toBe(true);

    const labAnswer = await service.ask({
      request: { query: "What is a stock?", cursor: 0, locale: "en" },
      context: labContext,
    });
    const lifeAnswer = await service.ask({
      request: { query: "Change my cash balance", cursor: 0, locale: "en" },
      context: lifeContext,
    });

    expect(labAnswer.mode).toBe("offline");
    expect(labAnswer.reply.status).toBe("grounded");
    expect(labAnswer.reply.limitations.join(" ")).toMatch(/read-only|cannot change/i);
    expect(lifeAnswer.reply.status).toBe("out_of_scope");
    expect(JSON.stringify(lab)).toBe(labBefore);
    expect(JSON.stringify(life)).toBe(lifeBefore);
  });

  it("keeps web research, video research and live teaching fail-closed by default", () => {
    const flags = mentorFeatureFlagsFromEnv({});
    expect(flags.webResearch).toBe(false);
    expect(flags.videoResearch).toBe(false);
    expect(flags.liveTeaching).toBe(false);
    expect(flags.budgetDashboard).toBe(true);
    expect(flags.evaluationDashboard).toBe(true);
    const service = createMentorService(flags);
    expect(service.links.budget).toBe("/mentor/resources");
    expect(service.links.evaluation).toBe("/mentor/evaluation");
  });

  it("preserves environment identity across Academy-style and Lab asks", async () => {
    const service = createMentorService();
    const context = labMentorContext(createInitialLabState(DEFAULT_SCENARIO));
    const result = await service.ask({
      request: { query: "Explain diversification", cursor: 0, locale: "en" },
      context,
    });
    expect(result.environment.area).toBe("lab");
    expect(result.environment.identity).toBe(context.identity);
    expect(result.environment.factCount).toBe(context.facts.length);
    expect(result.reply.knowledgeId).toBe("day-02");
  });
});

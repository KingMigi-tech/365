import type { TokenBudgetManager } from "../budget/manager";
import { buildResearchAnswer } from "./answer";
import { extractEvidenceFromSources } from "./extract";
import { assessResearchNeed } from "./need";
import { normalizeSearchHits, type ResearchSearchProvider } from "./provider";
import { proposeKnowledgeFromEvidence } from "./propose";
import type { ProposalStore } from "./proposals";
import { buildResearchQuery } from "./query";
import {
  RESEARCH_DEFAULT_TOKEN_ESTIMATE,
  RESEARCH_MAX_ROUNDS,
  RESEARCH_MAX_TOOL_CALLS,
  researchAnswerSchema,
  type ResearchAnswer,
  type ResearchNeed,
} from "./schema";
import { verifyEvidence } from "./verify";

export type ResearchOrchestratorOptions = {
  provider: ResearchSearchProvider;
  budget: TokenBudgetManager;
  proposals?: ProposalStore;
  enabled?: boolean;
  now?: () => number;
  maxToolCalls?: number;
  maxRounds?: number;
  tokenEstimate?: number;
};

export type ResearchRunInput = {
  question: string;
  requestId: string;
  conversationId?: string;
  localGrounded?: boolean;
  localHitCount?: number;
  signal?: AbortSignal;
};

/**
 * Secure research pipeline: need → query → retrieve → credibility → extract →
 * cross-check → cited answer → pending knowledge proposals. Bound loops and spend.
 */
export function createResearchOrchestrator(options: ResearchOrchestratorOptions) {
  const enabled = options.enabled ?? true;
  const maxToolCalls = options.maxToolCalls ?? RESEARCH_MAX_TOOL_CALLS;
  const maxRounds = options.maxRounds ?? RESEARCH_MAX_ROUNDS;
  const tokenEstimate = options.tokenEstimate ?? RESEARCH_DEFAULT_TOKEN_ESTIMATE;
  const now = options.now ?? Date.now;

  function assess(question: string, local?: { localGrounded?: boolean; localHitCount?: number }): ResearchNeed {
    return assessResearchNeed(question, local);
  }

  async function run(input: ResearchRunInput): Promise<ResearchAnswer> {
    const need = assess(input.question, {
      localGrounded: input.localGrounded,
      localHitCount: input.localHitCount,
    });

    if (!need.needed) {
      return researchAnswerSchema.parse({
        status: "insufficient",
        message: "Existing knowledge should be used instead of external research.",
        citations: [],
        evidence: [],
        contradictions: [],
        outdatedNotes: [],
        proposals: [],
        researchQuery: null,
        toolCallsUsed: 0,
        usage: { researchTokens: 0, reservedWeightedUnits: 0 },
        limitations: [need.reason, "External research was not started."],
        kind: "live_web",
      });
    }

    if (!enabled) {
      return researchAnswerSchema.parse({
        status: "blocked",
        message: "Web research is not enabled in this environment.",
        citations: [],
        evidence: [],
        contradictions: [],
        outdatedNotes: [],
        proposals: [],
        researchQuery: null,
        toolCallsUsed: 0,
        usage: { researchTokens: 0, reservedWeightedUnits: 0 },
        limitations: ["Set MENTOR_RESEARCH_ENABLED=true on the server after provider review."],
        kind: "live_web",
      });
    }

    const researchQuery = buildResearchQuery(input.question, need);
    const reserved = await options.budget.reserve({
      requestId: input.requestId,
      feature: "research",
      conversationId: input.conversationId,
      maxInputTokens: 0,
      maxOutputTokens: 0,
      researchTokens: tokenEstimate,
    });

    if (!reserved.ok) {
      return researchAnswerSchema.parse({
        status: "budget_exhausted",
        message: "Research could not start because the Mentor token budget refused the reservation.",
        citations: [],
        evidence: [],
        contradictions: [],
        outdatedNotes: [],
        proposals: [],
        researchQuery,
        toolCallsUsed: 0,
        usage: { researchTokens: 0, reservedWeightedUnits: 0 },
        limitations: [`Budget reservation failed: ${reserved.reason}`],
        kind: "live_web",
      });
    }

    const controller = input.signal ?? new AbortController().signal;
    let toolCallsUsed = 0;
    let sources = normalizeSearchHits([], new Date(now()).toISOString(), options.provider.id);

    try {
      for (let round = 0; round < maxRounds; round += 1) {
        if (toolCallsUsed >= maxToolCalls) break;
        if (controller.aborted) throw new Error("aborted");
        toolCallsUsed += 1;
        const hits = await options.provider.search(researchQuery.query, controller);
        sources = normalizeSearchHits(hits, new Date(now()).toISOString(), options.provider.id);
        const allowed = sources.filter(source => source.allowed);
        // One focused retrieve is enough when credible sources appear; avoid unbounded loops.
        if (allowed.length > 0) break;
      }

      if (toolCallsUsed > maxToolCalls) {
        throw new Error("Research tool-call limit exceeded");
      }

      // Search metadata is not proof that the destination exists or supports the excerpt.
      for (const source of sources) {
        if (!source.allowed || !options.provider.fetchPage || toolCallsUsed >= maxToolCalls) continue;
        toolCallsUsed += 1;
        const page = await options.provider.fetchPage(source.url, controller);
        source.pageVerified = Boolean(page && page.url === source.url && page.text.length <= 100_000
          && page.text.replace(/\s+/g, " ").includes(source.excerpt.replace(/\s+/g, " ")));
      }

      const evidence = extractEvidenceFromSources(
        sources.filter(source => source.allowed),
        researchQuery.focusTerms,
      );
      const verified = verifyEvidence(evidence, sources, new Date(now()));
      const proposals = proposeKnowledgeFromEvidence({
        question: input.question,
        sources,
        evidence: verified.evidence,
        now: new Date(now()).toISOString(),
      });
      for (const proposal of proposals) options.proposals?.add(proposal);

      const answer = buildResearchAnswer({
        sources,
        evidence: verified.evidence,
        contradictions: verified.contradictions,
        outdatedNotes: verified.outdatedNotes,
        researchQuery,
        toolCallsUsed,
        usage: {
          researchTokens: tokenEstimate,
          reservedWeightedUnits: reserved.weightedReserved,
        },
        proposals,
      });

      await options.budget.commit(reserved.reservationId, {
        inputTokens: 0,
        outputTokens: 0,
        researchTokens: tokenEstimate,
      });
      return answer;
    } catch {
      // Ambiguous/failed research still consumes the reservation (budget policy).
      await options.budget.commit(reserved.reservationId, {
        inputTokens: 0,
        outputTokens: 0,
        researchTokens: tokenEstimate,
      });
      return researchAnswerSchema.parse({
        status: "blocked",
        message: "Research failed closed without producing a cited answer.",
        citations: [],
        evidence: [],
        contradictions: [],
        outdatedNotes: [],
        proposals: [],
        researchQuery,
        toolCallsUsed,
        usage: {
          researchTokens: tokenEstimate,
          reservedWeightedUnits: reserved.weightedReserved,
        },
        limitations: [
          "Provider error, abort, or safety limit stopped research.",
          "Reserved research tokens were not released after failure.",
        ],
        kind: "live_web",
      });
    }
  }

  return { assess, run, maxToolCalls, maxRounds };
}

export type ResearchOrchestrator = ReturnType<typeof createResearchOrchestrator>;

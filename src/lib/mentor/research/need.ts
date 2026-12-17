import { researchNeedSchema, type ResearchNeed } from "./schema";

const CURRENT_FACT = /\b(today|current|latest|as of|right now|this (week|month|year)|202[4-9]|live rate|spot price)\b/i;
const REGULATOR = /\b(sec|finra|fca|esma|federal reserve|cftc|regulation|filing|10-k|prospectus)\b/i;
const MARKET_REF = /\b(nyse|nasdaq|exchange|ticker|symbol|margin requirement|circuit breaker)\b/i;
const LOCAL_OK = /\b(what is a (stock|bond|etf|share|dividend|candlestick)|how do (stocks|bonds|etfs) work|explain (diversification|compound interest|budgeting))\b/i;

/**
 * Decide whether existing authored knowledge should answer, or external research is warranted.
 * Conservative: prefer local education; research only for current/regulatory/market references.
 */
export function assessResearchNeed(
  question: string,
  options: { localGrounded?: boolean; localHitCount?: number } = {},
): ResearchNeed {
  const text = question.trim();
  if (!text) {
    return researchNeedSchema.parse({
      needed: false,
      reason: "Empty question",
      category: "unsupported",
    });
  }
  if (options.localGrounded && !CURRENT_FACT.test(text)) {
    return researchNeedSchema.parse({
      needed: false,
      reason: "Existing authored knowledge already grounds an answer",
      category: "local_knowledge",
    });
  }
  if ((options.localHitCount ?? 0) > 0 && LOCAL_OK.test(text) && !CURRENT_FACT.test(text)) {
    return researchNeedSchema.parse({
      needed: false,
      reason: "Curriculum-covered educational question without a current-fact cue",
      category: "general_education",
    });
  }
  if (CURRENT_FACT.test(text)) {
    return researchNeedSchema.parse({
      needed: true,
      reason: "Question asks for a current or dated external fact",
      category: "current_fact",
    });
  }
  if (REGULATOR.test(text)) {
    return researchNeedSchema.parse({
      needed: true,
      reason: "Question references regulatory or filing material",
      category: "regulator_rule",
    });
  }
  if (MARKET_REF.test(text) && !(options.localHitCount && options.localHitCount > 0)) {
    return researchNeedSchema.parse({
      needed: true,
      reason: "Question references exchange or market rules not covered locally",
      category: "market_reference",
    });
  }
  if ((options.localHitCount ?? 0) === 0) {
    return researchNeedSchema.parse({
      needed: true,
      reason: "No local knowledge hit; focused external research may help if sources are credible",
      category: "general_education",
    });
  }
  return researchNeedSchema.parse({
    needed: false,
    reason: "Local retrieval found material and no strong external-research cue",
    category: "local_knowledge",
  });
}

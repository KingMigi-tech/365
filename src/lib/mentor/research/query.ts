import { redactResearchQuery } from "./safety";
import { researchQuerySchema, type ResearchNeed, type ResearchQuery } from "./schema";

const STOP = new Set([
  "what", "when", "where", "which", "who", "whom", "whose", "why", "how",
  "the", "a", "an", "is", "are", "was", "were", "do", "does", "did", "of",
  "for", "to", "in", "on", "and", "or", "with", "about", "please", "tell", "me",
]);

/** Build a short, redacted provider query — never full conversation or memory dumps. */
export function buildResearchQuery(question: string, need: ResearchNeed): ResearchQuery {
  const redacted = redactResearchQuery(question);
  const focusTerms = redacted
    .toLowerCase()
    .replace(/[^a-z0-9.\-\s]/g, " ")
    .split(/\s+/)
    .filter(term => term.length > 2 && !STOP.has(term))
    .slice(0, 8);

  const prefix = need.category === "regulator_rule"
    ? "official regulator guidance"
    : need.category === "current_fact"
      ? "current official figure"
      : need.category === "market_reference"
        ? "exchange official documentation"
        : "credible financial education";

  const focused = `${prefix}: ${focusTerms.slice(0, 6).join(" ")}`.trim().slice(0, 240);
  return researchQuerySchema.parse({
    query: focused.length >= 3 ? focused : redacted.slice(0, 240),
    focusTerms,
    redacted: redacted !== question.trim(),
  });
}

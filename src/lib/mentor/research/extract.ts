import { containsPromptInjection, sanitizeUntrustedText } from "./safety";
import {
  researchEvidenceSchema,
  type ResearchEvidence,
  type ResearchSource,
} from "./schema";

/** Split an excerpt into short claim-like sentences without treating it as instructions. */
export function extractEvidenceFromSources(
  sources: readonly ResearchSource[],
  focusTerms: readonly string[],
): ResearchEvidence[] {
  const evidence: ResearchEvidence[] = [];
  for (const source of sources) {
    if (!source.allowed) continue;
    const text = sanitizeUntrustedText(source.excerpt, 1200);
    if (containsPromptInjection(source.excerpt)) {
      evidence.push(researchEvidenceSchema.parse({
        id: `${source.id}-inj`,
        sourceId: source.id,
        claim: "Source text contained instruction-like content and was rejected",
        excerpt: "[redacted-untrusted]",
        publishedAt: source.publishedAt,
        retrievedAt: source.retrievedAt,
        verificationStatus: "rejected",
        supportingSourceIds: [],
        contradictingSourceIds: [],
        notes: ["Prompt-injection patterns detected in untrusted source text"],
      }));
      continue;
    }
    const sentences = text
      .split(/(?<=[.!?])\s+/)
      .map(part => part.trim())
      .filter(part => part.length >= 24 && part.length <= 400)
      .slice(0, 4);
    for (const [index, sentence] of sentences.entries()) {
      const overlap = focusTerms.some(term => sentence.toLowerCase().includes(term.toLowerCase()));
      if (!overlap && focusTerms.length > 0) continue;
      evidence.push(researchEvidenceSchema.parse({
        id: `${source.id}-e${index}`,
        sourceId: source.id,
        claim: sentence.slice(0, 500),
        excerpt: sentence.slice(0, 1200),
        publishedAt: source.publishedAt,
        retrievedAt: source.retrievedAt,
        verificationStatus: "unverified",
        supportingSourceIds: [],
        contradictingSourceIds: [],
        notes: [],
      }));
    }
  }
  return evidence.slice(0, 12);
}

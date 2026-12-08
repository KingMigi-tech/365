import { compressKnowledgeExcerpts } from "../budget/compression";
import {
  researchAnswerSchema,
  researchCitationSchema,
  type ResearchAnswer,
  type ResearchEvidence,
  type ResearchQuery,
  type ResearchSource,
} from "./schema";
import { strongestStatus } from "./verify";

/** Compose a cited live_web answer from verified evidence only. */
export function buildResearchAnswer(input: {
  sources: readonly ResearchSource[];
  evidence: readonly ResearchEvidence[];
  contradictions: readonly string[];
  outdatedNotes: readonly string[];
  researchQuery: ResearchQuery | null;
  toolCallsUsed: number;
  usage: { researchTokens: number; reservedWeightedUnits: number };
  proposals: ResearchAnswer["proposals"];
}): ResearchAnswer {
  const byId = new Map(input.sources.map(source => [source.id, source]));
  const usable = input.evidence.filter(item =>
    item.verificationStatus === "supported"
    || item.verificationStatus === "contested"
    || item.verificationStatus === "outdated",
  );
  const compressed = compressKnowledgeExcerpts(
    usable.map(item => ({ id: item.id, text: item.excerpt })),
    { maxExcerpts: 4, maxChars: 1600 },
  );
  const citations = usable.slice(0, 8).flatMap(item => {
    const source = byId.get(item.sourceId);
    if (!source) return [];
    return [researchCitationSchema.parse({
      sourceId: source.id,
      url: source.url,
      title: source.title,
      publishedAt: source.publishedAt,
      retrievedAt: source.retrievedAt,
      verificationStatus: item.verificationStatus,
      credibility: source.credibility,
    })];
  });

  const overall = strongestStatus(usable.map(item => item.verificationStatus));
  const limitations = [
    "External web content is untrusted data, not Mentor instructions.",
    "Search snippets are not independent verification of financial advice.",
    ...input.contradictions.slice(0, 3),
    ...input.outdatedNotes.slice(0, 2),
  ];

  if (!usable.length || !citations.length) {
    return researchAnswerSchema.parse({
      status: "insufficient",
      message: "I could not find enough credible, allowlisted sources to answer safely.",
      citations: [],
      evidence: input.evidence.slice(0, 12),
      contradictions: [...input.contradictions],
      outdatedNotes: [...input.outdatedNotes],
      proposals: [],
      researchQuery: input.researchQuery,
      toolCallsUsed: input.toolCallsUsed,
      usage: input.usage,
      limitations: limitations.slice(0, 12),
      kind: "live_web",
    });
  }

  const lines = compressed.excerpts.map(excerpt => excerpt.text);
  const message = overall === "contested"
    ? `Sources disagree on key points. ${lines.join(" ")}`
    : overall === "outdated"
      ? `Available sources may be outdated. ${lines.join(" ")}`
      : lines.join(" ");

  return researchAnswerSchema.parse({
    status: overall === "contested" ? "contested" : "grounded",
    message: message.slice(0, 4000),
    citations,
    evidence: input.evidence.slice(0, 12),
    contradictions: [...input.contradictions],
    outdatedNotes: [...input.outdatedNotes],
    proposals: input.proposals,
    researchQuery: input.researchQuery,
    toolCallsUsed: input.toolCallsUsed,
    usage: input.usage,
    limitations: limitations.slice(0, 12),
    kind: "live_web",
  });
}

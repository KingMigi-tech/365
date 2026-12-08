import { createHash } from "node:crypto";
import { knowledgeProposalSchema, type KnowledgeProposal, type ResearchEvidence, type ResearchSource } from "./schema";

/** Propose verified knowledge for permanent storage — always pending human approval. */
export function proposeKnowledgeFromEvidence(input: {
  question: string;
  sources: readonly ResearchSource[];
  evidence: readonly ResearchEvidence[];
  now?: string;
}): KnowledgeProposal[] {
  const now = input.now ?? new Date().toISOString();
  const supported = input.evidence.filter(item => item.verificationStatus === "supported");
  if (supported.length < 1) return [];

  const bySource = new Map(input.sources.map(source => [source.id, source]));
  const chosen = supported.slice(0, 4);
  const urls = [...new Set(chosen.flatMap(item => {
    const source = bySource.get(item.sourceId);
    return source && source.allowed ? [source.url] : [];
  }))].slice(0, 6);
  if (!urls.length) return [];

  const summary = chosen.map(item => item.excerpt).join(" ").slice(0, 4000);
  const title = `Research note: ${input.question.trim().slice(0, 120)}`;
  const id = `proposal-${createHash("sha256").update(title).digest("hex").slice(0, 24)}`;
  return [knowledgeProposalSchema.parse({
    id,
    title,
    summary,
    sourceUrls: urls,
    evidenceIds: chosen.map(item => item.id),
    retrievedAt: now,
    publishedAt: chosen.map(item => item.publishedAt).find(Boolean) ?? null,
    verificationStatus: "supported",
    approval: {
      status: "pending",
      reviewer: null,
      reviewedAt: null,
      reason: null,
    },
    createdAt: now,
  })];
}

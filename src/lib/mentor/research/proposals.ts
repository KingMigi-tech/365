import type { KnowledgeCorpus } from "../rag";
import { createPendingEducationDocument } from "../rag/corpus";
import { knowledgeProposalSchema, type KnowledgeProposal } from "./schema";

/**
 * In-memory proposal store. Approved proposals ingest into the corpus as pending
 * education documents — permanent searchable storage still requires corpus approval.
 */
export function createProposalStore() {
  const proposals = new Map<string, KnowledgeProposal>();

  return {
    list() {
      return [...proposals.values()].map(item => structuredClone(item));
    },
    get(id: string) {
      const item = proposals.get(id);
      return item ? structuredClone(item) : undefined;
    },
    add(proposal: KnowledgeProposal) {
      const parsed = knowledgeProposalSchema.parse(proposal);
      if (parsed.approval.status !== "pending") {
        throw new Error("New research proposals must start as pending");
      }
      proposals.set(parsed.id, parsed);
      return structuredClone(parsed);
    },
    reject(id: string, reviewer: string, reason: string) {
      const existing = proposals.get(id);
      if (!existing) throw new Error("Unknown proposal");
      const next = knowledgeProposalSchema.parse({
        ...existing,
        approval: {
          status: "rejected",
          reviewer,
          reviewedAt: new Date().toISOString(),
          reason,
        },
      });
      proposals.set(id, next);
      return structuredClone(next);
    },
    /**
     * Mark proposal approved and ingest a pending education document into the corpus.
     * The corpus document remains pending until a separate corpus.approve() call.
     */
    approveForCorpus(id: string, reviewer: string, corpus: KnowledgeCorpus, reason?: string) {
      const existing = proposals.get(id);
      if (!existing) throw new Error("Unknown proposal");
      if (existing.approval.status !== "pending") throw new Error("Proposal is not pending");
      const reviewedAt = new Date().toISOString();
      const next = knowledgeProposalSchema.parse({
        ...existing,
        approval: {
          status: "approved",
          reviewer,
          reviewedAt,
          reason: reason ?? "Approved for corpus ingest as pending education",
        },
      });
      proposals.set(id, next);

      const docId = `research-${existing.id}`.slice(0, 120);
      const document = corpus.ingest(createPendingEducationDocument({
        id: docId,
        title: existing.title,
        version: "research-1",
        text: [
          existing.summary,
          `Sources: ${existing.sourceUrls.join(", ")}`,
          `Retrieved: ${existing.retrievedAt}`,
          existing.publishedAt ? `Published: ${existing.publishedAt}` : "",
        ].filter(Boolean).join("\n\n"),
      }));
      return { proposal: structuredClone(next), document };
    },
  };
}

export type ProposalStore = ReturnType<typeof createProposalStore>;

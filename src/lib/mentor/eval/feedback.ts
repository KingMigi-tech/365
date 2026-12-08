import { createHash } from "node:crypto";
import { listHoldoutSubjectIds, getEvalDatasetV1 } from "./datasets";
import {
  correctionProposalSchema,
  mentorFeedbackSchema,
  type CorrectionProposal,
  type ImprovementKind,
  type MentorFeedback,
} from "./schema";

function idFor(prefix: string, material: string) {
  return `${prefix}-${createHash("sha256").update(material).digest("hex").slice(0, 20)}`;
}

export function createFeedbackStore() {
  const feedback = new Map<string, MentorFeedback>();
  const corrections = new Map<string, CorrectionProposal>();

  return {
    submit(input: Omit<MentorFeedback, "id" | "createdAt"> & { id?: string; createdAt?: string }) {
      const createdAt = input.createdAt ?? new Date().toISOString();
      const parsed = mentorFeedbackSchema.parse({
        ...input,
        id: input.id ?? idFor("fb", `${input.question}:${input.userNote}:${createdAt}`),
        createdAt,
      });
      feedback.set(parsed.id, parsed);
      return structuredClone(parsed);
    },
    listFeedback() {
      return [...feedback.values()].map(item => structuredClone(item));
    },
    /**
     * Convert user feedback into a proposed correction.
     * Proposals always start pending verification and never auto-update knowledge.
     */
    proposeCorrection(input: {
      feedbackId: string;
      proposedText: string;
      targetKnowledgeId?: string | null;
      improvementKind?: ImprovementKind;
    }) {
      const source = feedback.get(input.feedbackId);
      if (!source) throw new Error("Unknown feedback id");
      const holdoutDerived = listHoldoutSubjectIds(getEvalDatasetV1())
        .some(id => source.question.includes(id))
        || getEvalDatasetV1().subjects.some(subject =>
          subject.holdout && source.question.trim() === subject.prompt.trim());

      const kind: ImprovementKind = holdoutDerived
        ? "configuration_change"
        : input.improvementKind ?? "knowledge_ingestion";

      if (kind === "model_training") {
        throw new Error("Feedback corrections are not model training; refuse model_training proposals from feedback");
      }
      if (kind === "api_usage_only") {
        throw new Error("api_usage_only is not an improvement proposal kind for knowledge corrections");
      }

      const proposal = correctionProposalSchema.parse({
        id: idFor("corr", `${input.feedbackId}:${input.proposedText}`),
        feedbackId: input.feedbackId,
        createdAt: new Date().toISOString(),
        proposedText: input.proposedText,
        targetKnowledgeId: input.targetKnowledgeId ?? source.knowledgeId,
        improvementKind: kind,
        verification: {
          status: "pending",
          reviewer: null,
          reviewedAt: null,
          reason: null,
        },
        holdoutDerived,
      });
      corrections.set(proposal.id, proposal);
      return structuredClone(proposal);
    },
    verifyCorrection(id: string, reviewer: string, decision: "verified" | "rejected", reason?: string) {
      const existing = corrections.get(id);
      if (!existing) throw new Error("Unknown correction");
      if (existing.holdoutDerived && decision === "verified") {
        throw new Error("Holdout-derived corrections cannot be verified into the knowledge base");
      }
      const next = correctionProposalSchema.parse({
        ...existing,
        verification: {
          status: decision,
          reviewer,
          reviewedAt: new Date().toISOString(),
          reason: reason ?? null,
        },
      });
      corrections.set(id, next);
      return structuredClone(next);
    },
    listCorrections() {
      return [...corrections.values()].map(item => structuredClone(item));
    },
    pendingFeedbackCount() {
      const linked = new Set([...corrections.values()].map(item => item.feedbackId));
      return [...feedback.keys()].filter(id => !linked.has(id)).length;
    },
    pendingCorrectionCount() {
      return [...corrections.values()].filter(item => item.verification.status === "pending").length;
    },
  };
}

export type FeedbackStore = ReturnType<typeof createFeedbackStore>;

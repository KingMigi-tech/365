import type { KnowledgeCorpus } from "../rag";
import { createPendingEducationDocument } from "../rag/corpus";
import { knowledgeProposalSchema, type KnowledgeProposal } from "../research/schema";
import type { VideoResearchFinding } from "./schema";

/** Convert approved video findings into pending web-style knowledge proposals for corpus ingest. */
export function proposeFromVideoFinding(finding: VideoResearchFinding): KnowledgeProposal[] {
  if (finding.approval.status !== "approved") return [];
  const concepts = finding.concepts.slice(0, 3);
  if (!concepts.length) return [];
  const summary = [
    finding.viewingDisclosure,
    ...concepts.map(concept => `${concept.label}: ${concept.explanation}`),
    ...finding.claims.filter(claim => claim.webVerificationStatus === "supported").map(claim => claim.claim),
  ].join("\n\n").slice(0, 4000);

  return [knowledgeProposalSchema.parse({
    id: `video-${finding.asset.contentDigest.slice(0, 20)}`,
    title: `Video research: ${finding.asset.title}`.slice(0, 300),
    summary,
    sourceUrls: finding.asset.uri.startsWith("http") ? [finding.asset.uri] : ["https://journey.local/authorized-media"],
    evidenceIds: concepts.map(concept => concept.id),
    retrievedAt: finding.engine.processedAt,
    publishedAt: finding.asset.publishedAt,
    verificationStatus: finding.claims.some(claim => claim.webVerificationStatus === "contested")
      ? "contested"
      : "supported",
    approval: {
      status: "pending",
      reviewer: null,
      reviewedAt: null,
      reason: null,
    },
    createdAt: finding.engine.processedAt,
  })];
}

export function approveVideoFinding(
  finding: VideoResearchFinding,
  reviewer: string,
  reason?: string,
): VideoResearchFinding {
  return {
    ...finding,
    approval: {
      status: "approved",
      reviewer,
      reviewedAt: new Date().toISOString(),
      reason: reason ?? "Approved video research finding",
    },
  };
}

export function ingestApprovedVideoFinding(
  finding: VideoResearchFinding,
  corpus: KnowledgeCorpus,
  reviewer: string,
) {
  if (finding.approval.status !== "approved") {
    throw new Error("Video finding must be approved before corpus ingest");
  }
  const proposals = proposeFromVideoFinding(finding);
  const documents = [];
  for (const proposal of proposals) {
    const doc = corpus.ingest(createPendingEducationDocument({
      id: `video-edu-${proposal.id}`.slice(0, 120),
      title: proposal.title,
      version: "video-1",
      text: [
        proposal.summary,
        `Asset: ${finding.asset.id}`,
        `Modality: ${finding.engine.modalityUsed}`,
        `Disclosure: ${finding.viewingDisclosure}`,
        `Reviewed by: ${reviewer}`,
      ].join("\n\n"),
      href: finding.asset.uri.startsWith("http") ? finding.asset.uri : null,
    }));
    documents.push(doc);
  }
  return { proposals, documents };
}

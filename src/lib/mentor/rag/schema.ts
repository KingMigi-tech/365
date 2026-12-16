import { z } from "zod";

export const knowledgeApprovalSchema = z.object({
  status: z.enum(["pending", "approved", "rejected", "withdrawn"]),
  reviewer: z.string().trim().min(1).max(120).nullable(),
  reviewedAt: z.iso.datetime().nullable(),
  reason: z.string().trim().max(500).nullable(),
}).strict().superRefine((approval, ctx) => {
  if (approval.status === "approved" && (!approval.reviewer || !approval.reviewedAt))
    ctx.addIssue({ code: "custom", message: "Approved knowledge requires reviewer evidence" });
  if (approval.status === "withdrawn" && !approval.reason)
    ctx.addIssue({ code: "custom", message: "Withdrawal requires a reason" });
});

export const knowledgeDocumentSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().trim().min(1).max(300),
  version: z.string().trim().min(1).max(40),
  locale: z.literal("en"),
  /** General educational knowledge only — never learner memory. */
  kind: z.enum(["academy", "approved_education"]),
  approval: knowledgeApprovalSchema,
  source: z.object({
    origin: z.enum(["academy_curriculum", "founder_approved_upload"]),
    path: z.string().max(260).nullable(),
    href: z.string().max(260).nullable(),
    license: z.string().max(120).nullable(),
  }).strict(),
  contentDigest: z.string().min(16).max(128),
  sections: z.array(z.object({
    id: z.string().min(1).max(120),
    title: z.string().trim().min(1).max(300),
    text: z.string().trim().min(1).max(12000),
  }).strict()).min(1).max(200),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  revision: z.number().int().positive().max(10_000),
}).strict();

export type KnowledgeDocument = z.infer<typeof knowledgeDocumentSchema>;
export type KnowledgeApproval = z.infer<typeof knowledgeApprovalSchema>;

export const knowledgeChunkSchema = z.object({
  id: z.string().min(1).max(160),
  documentId: z.string().min(1).max(120),
  revision: z.number().int().positive(),
  title: z.string().max(300),
  text: z.string().min(1).max(12000),
  order: z.number().int().nonnegative(),
  tokenEstimate: z.number().int().positive().max(20_000),
  terms: z.array(z.string()).max(400),
  embedding: z.array(z.number().finite()).max(512).nullable(),
  metadata: z.object({
    kind: z.enum(["academy", "approved_education"]),
    href: z.string().nullable(),
    version: z.string(),
    approvalStatus: z.enum(["pending", "approved", "rejected", "withdrawn"]),
  }).strict(),
}).strict();

export type KnowledgeChunk = z.infer<typeof knowledgeChunkSchema>;

/** Soft floor: weak single-term body hits must not become grounded answers. */
export const RAG_MIN_LEXICAL_SCORE = 2;
/** Half of content terms is enough for short Academy queries (2/3 ≈ 0.666 failed the old 0.67 cut). */
export const RAG_MIN_COVERAGE = 0.5;
export const RAG_MAX_CHUNKS = 3;
export const RAG_MAX_TOKENS = 700;

import { z } from "zod";

export const credibilityTiers = [
  "official_regulator",
  "exchange",
  "academic",
  "official_docs",
  "credible_education",
  "unknown",
  "blocked",
] as const;

export type CredibilityTier = (typeof credibilityTiers)[number];

export const verificationStatuses = [
  "unverified",
  "supported",
  "contested",
  "outdated",
  "rejected",
] as const;

export type VerificationStatus = (typeof verificationStatuses)[number];

export const researchNeedSchema = z.object({
  needed: z.boolean(),
  reason: z.string().max(400),
  category: z.enum([
    "local_knowledge",
    "current_fact",
    "regulator_rule",
    "market_reference",
    "general_education",
    "unsupported",
  ]),
}).strict();

export type ResearchNeed = z.infer<typeof researchNeedSchema>;

export const researchQuerySchema = z.object({
  query: z.string().trim().min(3).max(240),
  focusTerms: z.array(z.string().min(1).max(60)).max(8),
  redacted: z.boolean(),
}).strict();

export type ResearchQuery = z.infer<typeof researchQuerySchema>;

export const researchSourceSchema = z.object({
  id: z.string().min(1).max(80),
  url: z.string().url().max(2000),
  title: z.string().max(300),
  domain: z.string().max(253),
  publishedAt: z.iso.datetime().nullable(),
  retrievedAt: z.iso.datetime(),
  excerpt: z.string().max(2000),
  credibility: z.enum(credibilityTiers),
  credibilityScore: z.number().min(0).max(1),
  allowed: z.boolean(),
  pageVerified: z.boolean().default(false),
  blockReason: z.string().max(200).nullable(),
}).strict();

export type ResearchSource = z.infer<typeof researchSourceSchema>;

export const researchEvidenceSchema = z.object({
  id: z.string().min(1).max(80),
  sourceId: z.string().min(1).max(80),
  claim: z.string().max(500),
  excerpt: z.string().max(1200),
  publishedAt: z.iso.datetime().nullable(),
  retrievedAt: z.iso.datetime(),
  verificationStatus: z.enum(verificationStatuses),
  supportingSourceIds: z.array(z.string()).max(6),
  contradictingSourceIds: z.array(z.string()).max(6),
  notes: z.array(z.string().max(240)).max(6),
}).strict();

export type ResearchEvidence = z.infer<typeof researchEvidenceSchema>;

export const researchCitationSchema = z.object({
  sourceId: z.string(),
  url: z.string().url(),
  title: z.string(),
  publishedAt: z.iso.datetime().nullable(),
  retrievedAt: z.iso.datetime(),
  verificationStatus: z.enum(verificationStatuses),
  credibility: z.enum(credibilityTiers),
}).strict();

export type ResearchCitation = z.infer<typeof researchCitationSchema>;

export const knowledgeProposalSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(300),
  summary: z.string().min(1).max(4000),
  sourceUrls: z.array(z.string().url()).min(1).max(6),
  evidenceIds: z.array(z.string()).min(1).max(12),
  retrievedAt: z.iso.datetime(),
  publishedAt: z.iso.datetime().nullable(),
  verificationStatus: z.enum(verificationStatuses),
  approval: z.object({
    status: z.enum(["pending", "approved", "rejected"]),
    reviewer: z.string().max(120).nullable(),
    reviewedAt: z.iso.datetime().nullable(),
    reason: z.string().max(500).nullable(),
  }).strict(),
  createdAt: z.iso.datetime(),
}).strict();

export type KnowledgeProposal = z.infer<typeof knowledgeProposalSchema>;

export const researchAnswerSchema = z.object({
  status: z.enum(["grounded", "contested", "insufficient", "blocked", "budget_exhausted"]),
  message: z.string().max(4000),
  citations: z.array(researchCitationSchema).max(8),
  evidence: z.array(researchEvidenceSchema).max(12),
  contradictions: z.array(z.string().max(400)).max(8),
  outdatedNotes: z.array(z.string().max(400)).max(8),
  proposals: z.array(knowledgeProposalSchema).max(3),
  researchQuery: researchQuerySchema.nullable(),
  toolCallsUsed: z.number().int().nonnegative(),
  usage: z.object({
    researchTokens: z.number().int().nonnegative(),
    reservedWeightedUnits: z.number().int().nonnegative(),
  }).strict(),
  limitations: z.array(z.string().max(300)).max(12),
  kind: z.literal("live_web"),
}).strict();

export type ResearchAnswer = z.infer<typeof researchAnswerSchema>;

export const RESEARCH_MAX_TOOL_CALLS = 3;
export const RESEARCH_MAX_ROUNDS = 2;
export const RESEARCH_MAX_SOURCES = 5;
export const RESEARCH_DEFAULT_TOKEN_ESTIMATE = 1200;

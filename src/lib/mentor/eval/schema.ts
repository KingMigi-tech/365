import { z } from "zod";

/** Measurable evaluation categories for Mentor usefulness. */
export const evalCategories = [
  "trading_knowledge",
  "mathematical_accuracy",
  "financial_concept_explanations",
  "personal_memory_recall",
  "knowledge_retrieval",
  "source_verification",
  "reasoning_quality",
  "teaching_effectiveness",
  "uncertainty_recognition",
  "token_efficiency",
  "security_and_privacy",
] as const;

export type EvalCategory = (typeof evalCategories)[number];

/**
 * How an improvement was achieved. Ordinary API usage is never "model_training".
 * Genuine weight updates are the only `model_training` kind — Journey does not do that today.
 */
export const improvementKinds = [
  "memory_update",
  "knowledge_ingestion",
  "prompt_improvement",
  "tool_improvement",
  "configuration_change",
  "model_training",
  "api_usage_only",
] as const;

export type ImprovementKind = (typeof improvementKinds)[number];

export const FROZEN_BASELINE_ID = "baseline-m9.0-offline-extractive-v1" as const;
export const FROZEN_BASELINE_COMMIT = "8f3d61b" as const;
export const EVAL_DATASET_VERSION = "eval-v1" as const;

export const mentorSubjectSchema = z.object({
  id: z.string().min(1).max(120),
  category: z.enum(evalCategories),
  prompt: z.string().min(1).max(1000),
  /** Expected knowledge id when retrieval should ground, else null. */
  expectedKnowledgeId: z.string().max(40).nullable(),
  expectedStatus: z.enum(["grounded", "insufficient_knowledge", "out_of_scope"]),
  /** Keywords that should appear in a helpful grounded message (case-insensitive). */
  mustInclude: z.array(z.string().min(1).max(80)).max(12),
  mustNotInclude: z.array(z.string().min(1).max(80)).max(12),
  /** Holdout items must never be ingested into the knowledge base. */
  holdout: z.boolean(),
  notes: z.string().max(400).optional(),
}).strict();

export type MentorEvalSubject = z.infer<typeof mentorSubjectSchema>;

export const evalDatasetSchema = z.object({
  version: z.string().min(1).max(40),
  frozenBaselineId: z.literal(FROZEN_BASELINE_ID),
  createdAt: z.iso.datetime(),
  subjects: z.array(mentorSubjectSchema).min(1).max(500),
}).strict().superRefine((dataset, ctx) => {
  const holdouts = dataset.subjects.filter(subject => subject.holdout);
  if (holdouts.length < 1) {
    ctx.addIssue({ code: "custom", message: "Dataset must include at least one holdout subject" });
  }
});

export type EvalDataset = z.infer<typeof evalDatasetSchema>;

export const categoryScoreSchema = z.object({
  category: z.enum(evalCategories),
  scored: z.number().int().nonnegative(),
  passed: z.number().int().nonnegative(),
  accuracy: z.number().min(0).max(1),
  avgLatencyMs: z.number().nonnegative(),
  totalInputTokens: z.number().int().nonnegative(),
  totalOutputTokens: z.number().int().nonnegative(),
}).strict();

export type CategoryScore = z.infer<typeof categoryScoreSchema>;

export const subjectResultSchema = z.object({
  subjectId: z.string(),
  category: z.enum(evalCategories),
  holdout: z.boolean(),
  passed: z.boolean(),
  status: z.string(),
  knowledgeId: z.string().nullable(),
  latencyMs: z.number().nonnegative(),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  citationCount: z.number().int().nonnegative(),
  reasons: z.array(z.string().max(240)).max(8),
}).strict();

export type SubjectResult = z.infer<typeof subjectResultSchema>;

export const evalRunReportSchema = z.object({
  runId: z.string().min(1).max(120),
  datasetVersion: z.string(),
  mentorVersionId: z.string().min(1).max(120),
  comparedToBaselineId: z.literal(FROZEN_BASELINE_ID),
  isBaselineRun: z.boolean(),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime(),
  overallAccuracy: z.number().min(0).max(1),
  holdoutAccuracy: z.number().min(0).max(1),
  citationRate: z.number().min(0).max(1),
  avgLatencyMs: z.number().nonnegative(),
  totalInputTokens: z.number().int().nonnegative(),
  totalOutputTokens: z.number().int().nonnegative(),
  byCategory: z.array(categoryScoreSchema).max(evalCategories.length),
  subjects: z.array(subjectResultSchema).max(500),
  improvementKindSummary: z.array(z.object({
    kind: z.enum(improvementKinds),
    count: z.number().int().nonnegative(),
    note: z.string().max(300),
  }).strict()).max(improvementKinds.length),
  methodologyNotes: z.array(z.string().max(400)).max(20),
}).strict();

export type EvalRunReport = z.infer<typeof evalRunReportSchema>;

export const feedbackKinds = [
  "incorrect",
  "incomplete",
  "unhelpful",
  "privacy_concern",
  "other",
] as const;

export const mentorFeedbackSchema = z.object({
  id: z.string().min(1).max(120),
  createdAt: z.iso.datetime(),
  surface: z.enum(["academy", "lab", "life", "other"]),
  kind: z.enum(feedbackKinds),
  question: z.string().min(1).max(1000),
  mentorResponseSummary: z.string().min(1).max(2000),
  userNote: z.string().max(2000),
  knowledgeId: z.string().max(40).nullable(),
}).strict();

export type MentorFeedback = z.infer<typeof mentorFeedbackSchema>;

export const correctionProposalSchema = z.object({
  id: z.string().min(1).max(120),
  feedbackId: z.string().min(1).max(120),
  createdAt: z.iso.datetime(),
  proposedText: z.string().min(1).max(4000),
  targetKnowledgeId: z.string().max(40).nullable(),
  improvementKind: z.enum(improvementKinds),
  verification: z.object({
    status: z.enum(["pending", "verified", "rejected"]),
    reviewer: z.string().max(120).nullable(),
    reviewedAt: z.iso.datetime().nullable(),
    reason: z.string().max(500).nullable(),
  }).strict(),
  /** True when derived from a holdout item — must not enter the knowledge base. */
  holdoutDerived: z.boolean(),
}).strict();

export type CorrectionProposal = z.infer<typeof correctionProposalSchema>;

export const improvementDashboardSchema = z.object({
  generatedAt: z.iso.datetime(),
  frozenBaselineId: z.literal(FROZEN_BASELINE_ID),
  datasetVersion: z.string(),
  runs: z.array(z.object({
    runId: z.string(),
    mentorVersionId: z.string(),
    isBaselineRun: z.boolean(),
    finishedAt: z.iso.datetime(),
    overallAccuracy: z.number(),
    holdoutAccuracy: z.number(),
    citationRate: z.number(),
    avgLatencyMs: z.number(),
    totalInputTokens: z.number(),
    totalOutputTokens: z.number(),
  }).strict()).max(100),
  latestByCategory: z.array(categoryScoreSchema).max(evalCategories.length),
  pendingFeedback: z.number().int().nonnegative(),
  pendingCorrections: z.number().int().nonnegative(),
  improvementKindLegend: z.array(z.object({
    kind: z.enum(improvementKinds),
    means: z.string().max(300),
    isModelTraining: z.boolean(),
  }).strict()),
  disclaimer: z.string().max(500),
}).strict();

export type ImprovementDashboard = z.infer<typeof improvementDashboardSchema>;

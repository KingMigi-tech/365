import { z } from "zod";

/** Long-term memory kinds. Short-term chat stays in the Mentor panel and is not stored here. */
export const memoryKinds = [
  "preference",
  "goal",
  "lesson",
  "mastery",
  "misconception",
  "question",
  "conversation",
  "correction",
] as const;

export const memoryProvenanceSchema = z.object({
  source: z.enum(["learner", "quiz", "system", "conversation"]),
  detail: z.string().max(240).optional(),
}).strict();

export const memoryRecordSchema = z.object({
  id: z.string().min(8).max(80),
  subjectId: z.string().min(8).max(80),
  kind: z.enum(memoryKinds),
  /** Stable key used for dedupe and contradiction supersession within a subject. */
  key: z.string().min(1).max(160),
  summary: z.string().trim().min(1).max(500),
  tags: z.array(z.string().min(1).max(40)).max(12).default([]),
  confidence: z.number().min(0).max(1),
  provenance: memoryProvenanceSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime().nullable(),
  supersededBy: z.string().max(80).nullable().default(null),
  deletedAt: z.iso.datetime().nullable().default(null),
  version: z.number().int().positive().max(10_000),
}).strict();

export type MemoryRecord = z.infer<typeof memoryRecordSchema>;
export type MemoryKind = MemoryRecord["kind"];
export type MemoryProvenance = z.infer<typeof memoryProvenanceSchema>;

export const MEMORY_CONSENT_VERSION = "m9.1-v1";
export const MEMORY_STORE_KEY = "miguel365.mentor.memory.v1";
/** Evidence and digests expire after 90 days of inactivity unless renewed. Preferences/goals do not auto-expire. */
export const MEMORY_EVIDENCE_TTL_MS = 90 * 24 * 60 * 60 * 1000;
export const MEMORY_RELEVANCE_LIMIT = 8;

export const memoryConsentSchema = z.object({
  enabled: z.literal(true),
  version: z.literal(MEMORY_CONSENT_VERSION),
  acceptedAt: z.iso.datetime(),
}).strict();

export const memoryEnvelopeSchema = z.object({
  format: z.literal(MEMORY_STORE_KEY),
  subjectId: z.string().min(8).max(80),
  consent: memoryConsentSchema.nullable(),
  records: z.array(memoryRecordSchema).max(500),
  updatedAt: z.iso.datetime(),
}).strict();

export type MemoryEnvelope = z.infer<typeof memoryEnvelopeSchema>;

export const memoryExportSchema = z.object({
  exportedAt: z.iso.datetime(),
  consentVersion: z.literal(MEMORY_CONSENT_VERSION).nullable(),
  subjectId: z.string(),
  records: z.array(memoryRecordSchema),
}).strict();

export type MemoryExport = z.infer<typeof memoryExportSchema>;

export function newMemoryId(): string {
  return crypto.randomUUID();
}

export function newSubjectId(): string {
  return crypto.randomUUID();
}

export function digestQuestion(query: string, knowledgeId?: string | null): string {
  // Persist topic metadata only; queries may contain balances, passwords or account details.
  void query;
  return knowledgeId ? `Asked about ${knowledgeId}` : "Asked an educational question";
}

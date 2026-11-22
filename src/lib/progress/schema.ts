import { z } from "zod";
import type { MiguelStoreV1 } from "./types";

const dayProgressSchema = z
  .object({
    day: z.number().int().min(1).max(365),
    status: z.enum(["locked", "available", "in_progress", "completed", "needs_review"]),
    completedTeachSteps: z.array(z.string()).default([]),
    practiceCompleted: z.boolean().default(false),
    quizScore: z.number().nullable().default(null),
    quizPassed: z.boolean().default(false),
    reflectionText: z.string().nullable().optional().default(null),
    reflectionSaved: z.boolean().optional().default(false),
    completedAt: z.string().nullable().default(null),
    updatedAt: z.string(),
    xpAwarded: z.record(z.string(), z.literal(true)).optional().default({}),
  })
  .passthrough();

const storeSchema = z.object({
  version: z.literal(1),
  profile: z
    .object({
      id: z.string().min(1),
      displayName: z.string().optional(),
      challengeStartDate: z.string().min(4),
      createdAt: z.string(),
      timezone: z.string().min(1),
    })
    .passthrough(),
  dayProgress: z.record(z.string(), dayProgressSchema),
  learningJournal: z.array(z.record(z.string(), z.unknown())).default([]),
  productFeedback: z.array(z.record(z.string(), z.unknown())).default([]),
  streak: z.object({
    current: z.number().int().min(0),
    longest: z.number().int().min(0),
    lastActiveDate: z.string().nullable(),
  }),
  xp: z.number().min(0),
});

export type StoreParseResult =
  | { ok: true; store: MiguelStoreV1 }
  | { ok: false; error: string };

export function parseMiguelStoreJson(json: string): StoreParseResult {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return { ok: false, error: "Backup is not valid JSON." };
  }
  const parsed = storeSchema.safeParse(data);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: `Corrupt or incompatible backup: ${issue?.path.join(".") || "root"} ${issue?.message || ""}`.trim(),
    };
  }
  return { ok: true, store: parsed.data as unknown as MiguelStoreV1 };
}

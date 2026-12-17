import { z } from "zod";
import { gameContextSchema } from "./context";

export const tutorActions = ["explain", "simplify", "deeper", "example", "quiz", "retry", "beginning", "hint", "answer"] as const;
export const tutorRequestSchema = z.object({
  query: z.string().trim().min(1).max(1000),
  action: z.enum(tutorActions).optional(),
  knowledgeId: z.string().regex(/^day-\d{2,3}$/).optional(),
  cursor: z.number().int().min(0).max(99).default(0),
  quizId: z.string().max(120).optional(), choiceId: z.string().max(120).optional(),
  locale: z.literal("en").default("en"),
}).strict().superRefine((request, ctx) => {
  if (request.action === "answer" && (!request.knowledgeId || !request.quizId || !request.choiceId))
    ctx.addIssue({ code: "custom", message: "Answer requires knowledgeId, quizId and choiceId" });
  if (request.choiceId && request.action !== "answer")
    ctx.addIssue({ code: "custom", message: "choiceId is only valid for answer" });
});
export type TutorRequest = z.infer<typeof tutorRequestSchema>;
export const usageSchema = z.object({
  inputTokens: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  outputTokens: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  estimatedCostMicroUsd: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
}).strict();
export const tutorResponseSchema = z.object({
  status: z.enum(["grounded", "insufficient_knowledge", "out_of_scope"]),
  action: z.enum(tutorActions), knowledgeId: z.string().nullable(),
  message: z.string().max(2000),
  excerpts: z.array(z.object({ sourceId: z.string(), text: z.string().max(8000) }).strict()).max(6),
  citations: z.array(z.object({
    sourceId: z.string(), path: z.string(), href: z.string(), version: z.string(),
    reviewStatus: z.enum(["authored", "reviewed", "live_web"]),
  }).strict()).max(6),
  question: z.object({ id: z.string(), prompt: z.string(), choices: z.array(z.object({ id: z.string(), text: z.string() }).strict()) }).strict().nullable(),
  feedback: z.object({ correct: z.boolean(), explanation: z.string() }).strict().nullable(),
  limitations: z.array(z.string()).max(12), nextCursor: z.number().int().nonnegative(),
  gameContext: gameContextSchema.nullable(),
  usage: usageSchema.nullable(),
  provider: z.string().max(100), fallback: z.boolean(), latencyMs: z.number().nonnegative(),
}).strict();
export type TutorResponse = z.infer<typeof tutorResponseSchema>;

/** Style intents only. Unknown prose still requires relevant retrieved source material. */
export function inferAction(query: string): TutorRequest["action"] {
  if (/explain like (i['’]?m|i am) (10|ten)/i.test(query)) return "simplify";
  if (/go deeper/i.test(query)) return "deeper";
  if (/another example/i.test(query)) return "example";
  if (/test me/i.test(query)) return "quiz";
  if (/still (don['’]?t|do not) understand/i.test(query)) return "retry";
  if (/from (the )?beginning/i.test(query)) return "beginning";
  return "explain";
}

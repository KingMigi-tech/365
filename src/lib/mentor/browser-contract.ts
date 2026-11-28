import { z } from "zod";

export const browserTeachingRequest = z.object({
  lessonId: z.string().regex(/^day-\d{2,3}$/),
  question: z.string().trim().min(1).max(800),
}).strict();
export const browserTeachingAnswer = z.object({
  mode: z.literal("live"),
  explanation: z.string().min(1).max(4000),
  followUpQuestion: z.string().min(1).max(500),
  citations: z.array(z.object({
    sourceId: z.string().max(120), href: z.string().regex(/^\/learn\/\d{1,3}$/), version: z.string().max(120),
  }).strict()).min(1).max(6),
}).strict();
export type BrowserTeachingAnswer = z.infer<typeof browserTeachingAnswer>;

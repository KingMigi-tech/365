import { z } from "zod";

export const browserTeachingRequest = z
  .object({
    question: z.string().trim().min(1).max(800),
    /** Optional: pin Live teaching to a published Academy lesson for sourced answers. */
    lessonId: z.string().regex(/^day-\d{2,3}$/).optional(),
  })
  .strict();

export const browserTeachingAnswer = z
  .object({
    mode: z.literal("live"),
    /** Academy-backed claims vs clearly labelled general model teaching. Never invent citations. */
    evidence: z.enum(["academy_sourced", "general_model"]),
    explanation: z.string().min(1).max(4000),
    followUpQuestion: z.string().min(1).max(500),
    citations: z
      .array(
        z
          .object({
            sourceId: z.string().max(120),
            href: z.string().regex(/^\/learn\/\d{1,3}$/),
            version: z.string().max(120),
          })
          .strict(),
      )
      .max(6),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.evidence === "academy_sourced" && value.citations.length < 1) {
      ctx.addIssue({ code: "custom", message: "Sourced answers require Academy citations" });
    }
    if (value.evidence === "general_model" && value.citations.length > 0) {
      ctx.addIssue({ code: "custom", message: "General answers must not fabricate citations" });
    }
  });

export type BrowserTeachingAnswer = z.infer<typeof browserTeachingAnswer>;

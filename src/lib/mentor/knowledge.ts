import { z } from "zod";
import { curriculumRegistry } from "@/curriculum";
import { isFullLesson, type CurriculumEntry } from "@/curriculum/types";

const text = z.string().trim().min(1).max(8000);
const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9:._-]{0,119}$/);
const passageSchema = z.object({ id, title: text, text }).strict();
const quizSchema = z.object({
  id, prompt: text,
  choices: z.array(z.object({ id, text, correct: z.boolean() }).strict()).min(2).max(12),
  explanation: text,
}).strict().refine(q => q.choices.filter(c => c.correct).length === 1 &&
  new Set(q.choices.map(c => c.id)).size === q.choices.length, "Quiz needs unique choices and one correct answer");

export const knowledgeEntrySchema = z.object({
  id, version: text, locale: z.literal("en"), title: text,
  objectives: z.array(text).min(1).max(30), prerequisites: z.array(id).max(30),
  source: z.object({
    path: z.string().regex(/^src\/curriculum\/days\/day-\d{2,3}\.ts$/),
    day: z.number().int().min(1).max(365),
    href: z.string().regex(/^\/learn\/\d{1,3}$/),
    publicationStatus: z.literal("published"),
    ingestedAt: z.iso.datetime(),
    reviewStatus: z.enum(["authored", "reviewed", "withdrawn"]),
    reviewedAt: z.iso.datetime().nullable(), reviewer: text.nullable(),
  }).strict(),
  passages: z.array(passageSchema).min(1).max(100),
  explanations: z.object({
    beginner: z.array(id), intermediate: z.array(id), advanced: z.array(id),
  }).strict(),
  examples: z.array(passageSchema).max(100),
  callouts: z.array(passageSchema).max(100),
  analogies: z.array(passageSchema).max(100),
  workedSolutions: z.array(passageSchema).max(100),
  misconceptions: z.array(z.object({ id, statement: text, correction: text }).strict()).max(100),
  quizzes: z.array(quizSchema).max(100),
  correction: z.object({ previousVersion: text, reason: text }).strict().nullable(),
}).strict().superRefine((entry, ctx) => {
  const passages = [...entry.passages, ...entry.examples, ...entry.callouts, ...entry.analogies, ...entry.workedSolutions];
  if (new Set(passages.map(p => p.id)).size !== passages.length)
    ctx.addIssue({ code: "custom", message: "Duplicate passage IDs" });
  if (new Set(entry.quizzes.map(q => q.id)).size !== entry.quizzes.length)
    ctx.addIssue({ code: "custom", message: "Duplicate quiz IDs" });
  if (Object.values(entry.explanations).flat().some(ref => !entry.passages.some(p => p.id === ref)))
    ctx.addIssue({ code: "custom", message: "Explanation references missing passage" });
  if (entry.source.reviewStatus === "reviewed" && (!entry.source.reviewedAt || !entry.source.reviewer))
    ctx.addIssue({ code: "custom", message: "Review requires explicit evidence" });
  if (entry.source.href !== `/learn/${entry.source.day}` ||
      entry.source.path !== `src/curriculum/days/day-${String(entry.source.day).padStart(2, "0")}.ts`)
    ctx.addIssue({ code: "custom", message: "Source day, path and link disagree" });
});

export type KnowledgeEntry = z.infer<typeof knowledgeEntrySchema>;
export type Passage = z.infer<typeof passageSchema>;

/** Trusted repository ingestion only. Never pass learner-supplied content here. */
export function ingestAcademy(ingestedAt: string, entries: CurriculumEntry[] = curriculumRegistry): KnowledgeEntry[] {
  z.iso.datetime().parse(ingestedAt);
  const corpus = entries.filter(isFullLesson).filter(l => l.publicationStatus === "published").map(lesson => {
    const examples: Passage[] = lesson.guidedPractice.flatMap(practice => {
      if (practice.kind === "compare") return practice.options.map(option => ({
        id: `${practice.id}:${option.id}`, title: practice.prompt, text: option.text,
      }));
      if (practice.kind === "sort") return practice.items.map(item => ({
        id: `${practice.id}:${item.id}`, title: practice.prompt, text: item.text,
      }));
      // Other practice formats need a deliberate adapter; do not expose their answer keys as examples.
      return [];
    });
    return knowledgeEntrySchema.parse({
      id: lesson.id, version: lesson.version, locale: "en", title: lesson.title,
      objectives: lesson.learningObjectives,
      prerequisites: lesson.prerequisiteDayIds.map(day => `day-${String(day).padStart(2, "0")}`),
      source: {
        path: `src/curriculum/days/day-${String(lesson.day).padStart(2, "0")}.ts`,
        day: lesson.day, href: `/learn/${lesson.day}`, publicationStatus: "published", ingestedAt,
        reviewStatus: "authored", reviewedAt: null, reviewer: null,
      },
      passages: lesson.teach.map(step => ({ id: step.id, title: step.title, text: step.body.join("\n\n") })),
      explanations: { beginner: lesson.teach.map(step => step.id), intermediate: [], advanced: [] },
      examples,
      callouts: lesson.teach.filter(step => step.callout).map(step => ({
        id: `${step.id}:callout`, title: step.title, text: step.callout!,
      })),
      analogies: [], workedSolutions: [], misconceptions: [], quizzes: lesson.quiz, correction: null,
    });
  });
  if (new Set(corpus.map(e => e.id)).size !== corpus.length) throw new Error("Duplicate knowledge IDs");
  return corpus;
}

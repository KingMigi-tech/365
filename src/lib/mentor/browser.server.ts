import "server-only";
import { z } from "zod";
import { browserTeachingAnswer, browserTeachingRequest } from "./browser-contract";
import { ingestAcademy } from "./knowledge";
import { LocalKnowledgeRetriever } from "./retrieval";
import { compressKnowledgeExcerpts } from "./budget/compression";
import { mentorRequestAllowed } from "./safety.server";
import { tutor } from "./tutor";
import type { TeachingProvider } from "./teaching.server";

type Subject = { id: string };

/** Implement with one durable atomic transaction across subject and global budgets.
 * Reservations include failed/unknown attempts; never release on an ambiguous timeout. */
export interface MentorQuota {
  reserve(input: {
    subject: string;
    requestId: string;
    maxInputTokens: number;
    maxOutputTokens: number;
    /** Optional so token-only budget adapters (M9.5) remain valid; the handler always supplies it. */
    estimatedMicroUsd?: number;
  }): Promise<boolean>;
  reconcile?(requestId: string, usage: { inputTokens: number; outputTokens: number }): Promise<void>;
}

export type BrowserTeachingDependencies = {
  enabled: boolean;
  /** Comma-separated exact origins. */
  origin: string;
  authenticate: (request: Request) => Promise<Subject | null>;
  /** lessonId is null for clearly labelled general-model teaching. */
  authorize: (subject: Subject, lessonId: string | null) => Promise<boolean>;
  quota: MentorQuota;
  provider: TeachingProvider;
  /** Must reject secret-shaped/unsafe/unsupported generated claims before public release. */
  validateOutput: (
    answer: unknown,
    sourceIds: readonly string[],
    evidence: "academy_sourced" | "general_model",
  ) => Promise<boolean>;
  /** Worst-case micro-USD charged against global/subject budgets for one Live call. */
  estimatedMicroUsd?: number;
};

const generatedSourced = z
  .object({
    explanation: z.string().min(1).max(4000),
    followUpQuestion: z.string().min(1).max(500),
    sourceIds: z.array(z.string().max(120)).min(1).max(6),
  })
  .strict();

const generatedGeneral = z
  .object({
    explanation: z.string().min(1).max(4000),
    followUpQuestion: z.string().min(1).max(500),
    sourceIds: z.array(z.string().max(120)).max(0),
  })
  .strict();

async function readBody(request: Request) {
  if (!request.body) throw new Error("Missing body");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let value = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Timeout")), 3000);
  });
  try {
    while (true) {
      const part = await Promise.race([reader.read(), timeout]);
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 4096) throw new Error("Body limit");
      value += decoder.decode(part.value, { stream: true });
    }
    return JSON.parse(value + decoder.decode());
  } finally {
    clearTimeout(timer);
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

/** No defaults for auth, quota, transport or output review. No import of the CLI handler. */
export function createBrowserTeachingHandler(
  dependencies: () => Promise<BrowserTeachingDependencies | null>,
) {
  return async (request: Request): Promise<Response> => {
    const reply = (body: unknown, status = 200) =>
      Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
    const unavailable = () =>
      reply(
        {
          mode: "unavailable",
          error: "Live teaching is unavailable. Offline teaching is available in the panel.",
        },
        503,
      );
    try {
      const deps = await dependencies();
      if (!deps?.enabled) return unavailable();
      if (request.method !== "POST") return reply({ mode: "unavailable", error: "POST required" }, 405);
      const allowedOrigins = deps.origin
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      if (
        !allowedOrigins.includes(request.headers.get("origin") ?? "") ||
        request.headers.get("sec-fetch-site") === "cross-site"
      ) {
        return reply({ mode: "unavailable", error: "Origin rejected" }, 403);
      }
      const subject = await deps.authenticate(request);
      if (!subject) return reply({ mode: "unavailable", error: "Sign in required" }, 401);
      if (!request.headers.get("content-type")?.startsWith("application/json")) {
        return reply({ error: "JSON required" }, 415);
      }

      let input: z.infer<typeof browserTeachingRequest>;
      try {
        input = browserTeachingRequest.parse(await readBody(request));
      } catch {
        return reply({ error: "Invalid teaching request" }, 400);
      }
      if (!mentorRequestAllowed(input.question)) {
        return reply({ error: "Outside educational scope" }, 422);
      }
      if (!(await deps.authorize(subject, input.lessonId ?? null))) {
        return reply({ error: "Lesson access denied" }, 403);
      }

      const entries = ingestAcademy("2026-11-28T00:00:00.000Z");
      let evidence: "academy_sourced" | "general_model" = "general_model";
      let sources: { id: string; text: string }[] = [];
      let lesson: (typeof entries)[number] | undefined;

      if (input.lessonId) {
        lesson = entries.find((entry) => entry.id === input.lessonId);
        if (!lesson) return reply({ error: "Published lesson required" }, 422);
        const plan = await tutor(
          { query: input.question, knowledgeId: lesson.id },
          { knowledge: new LocalKnowledgeRetriever(entries) },
        );
        if (plan.status === "grounded") {
          evidence = "academy_sourced";
          // M9.5 compression bounds the excerpts sent to the provider (same ids, shorter text).
          const compressed = compressKnowledgeExcerpts(plan.excerpts.map((excerpt) => ({ id: excerpt.sourceId, text: excerpt.text })), { maxExcerpts: 4, maxChars: 2400 });
          sources = compressed.excerpts.map((excerpt) => ({ id: excerpt.id, text: excerpt.text }));
        }
      }

      if (JSON.stringify(sources).length > 12000) return unavailable();

      const estimatedMicroUsd = deps.estimatedMicroUsd ?? 0;
      const requestId = crypto.randomUUID();
      if (
        !(await deps.quota.reserve({
          subject: subject.id,
          requestId,
          maxInputTokens: 16000,
          maxOutputTokens: 600,
          estimatedMicroUsd,
        }))
      ) {
        return reply(
          { mode: "unavailable", error: "Live teaching limit reached. Use offline teaching." },
          429,
        );
      }

      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const result = await Promise.race([
          deps.provider.generate({ question: input.question, sources }, controller.signal),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              controller.abort();
              reject(new Error("Timeout"));
            }, 15000);
          }),
        ]);
        // Reconcile even if output validation later rejects the generated answer.
        if (deps.quota.reconcile) {
          const usage = z.object({ inputTokens: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER), outputTokens: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER) }).parse(result.usage);
          await deps.quota.reconcile(requestId, usage);
        }
        const answer =
          evidence === "academy_sourced"
            ? generatedSourced.parse(result.answer)
            : generatedGeneral.parse(result.answer);
        if (
          answer.sourceIds.some((id) => !sources.some((source) => source.id === id)) ||
          !(await deps.validateOutput(answer, sources.map((source) => source.id), evidence))
        ) {
          return unavailable();
        }
        return reply(
          browserTeachingAnswer.parse({
            mode: "live",
            evidence,
            explanation: answer.explanation,
            followUpQuestion: answer.followUpQuestion,
            citations:
              evidence === "academy_sourced" && lesson
                ? answer.sourceIds.map((sourceId) => ({
                    sourceId,
                    href: lesson.source.href,
                    version: lesson.version,
                  }))
                : [],
          }),
        );
      } finally {
        controller.abort();
        clearTimeout(timer);
      }
    } catch {
      return unavailable();
    }
  };
}

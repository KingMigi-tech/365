import "server-only";
import { z } from "zod";
import { browserTeachingAnswer, browserTeachingRequest } from "./browser-contract";
import { ingestAcademy } from "./knowledge";
import { LocalKnowledgeRetriever } from "./retrieval";
import { compressKnowledgeExcerpts } from "./budget/compression";
import { tutor } from "./tutor";
import type { TeachingProvider } from "./teaching.server";

type Subject = { id: string };
/** Implement with one durable atomic transaction across subject and global budgets.
 * Reservations include failed/unknown attempts; never release on an ambiguous timeout. */
export interface MentorQuota {
  reserve(input: { subject: string; requestId: string; maxInputTokens: number; maxOutputTokens: number }): Promise<boolean>;
}
export type BrowserTeachingDependencies = {
  enabled: boolean;
  origin: string;
  authenticate: (request: Request) => Promise<Subject | null>;
  authorize: (subject: Subject, lessonId: string) => Promise<boolean>;
  quota: MentorQuota;
  provider: TeachingProvider;
  /** Must reject secret-shaped/unsafe/unsupported generated claims before public release. */
  validateOutput: (answer: unknown, sourceIds: readonly string[]) => Promise<boolean>;
};

const generated = z.object({ explanation: z.string().min(1).max(4000),
  followUpQuestion: z.string().min(1).max(500), sourceIds: z.array(z.string().max(120)).min(1).max(6) }).strict();

async function readBody(request: Request) {
  if (!request.body) throw new Error("Missing body");
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0; let value = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Timeout")), 3000); });
  try {
    while (true) {
      const part = await Promise.race([reader.read(), timeout]);
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 4096) throw new Error("Body limit");
      value += decoder.decode(part.value, { stream: true });
    }
    return JSON.parse(value + decoder.decode());
  } finally { clearTimeout(timer); void reader.cancel().catch(() => {}); reader.releaseLock(); }
}

/** No defaults for auth, quota, transport or output review. No import of the CLI handler. */
export function createBrowserTeachingHandler(dependencies: () => Promise<BrowserTeachingDependencies | null>) {
  return async (request: Request): Promise<Response> => {
    const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
    const unavailable = () => reply({ mode: "unavailable", error: "Live teaching is unavailable. Offline teaching is available in the panel." }, 503);
    try {
      const deps = await dependencies();
      if (!deps?.enabled) return unavailable();
      if (request.method !== "POST") return reply({ mode: "unavailable", error: "POST required" }, 405);
      if (request.headers.get("origin") !== deps.origin || request.headers.get("sec-fetch-site") === "cross-site")
        return reply({ mode: "unavailable", error: "Origin rejected" }, 403);
      const subject = await deps.authenticate(request);
      if (!subject) return reply({ mode: "unavailable", error: "Sign in required" }, 401);
      if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "JSON required" }, 415);
      let input: z.infer<typeof browserTeachingRequest>;
      try { input = browserTeachingRequest.parse(await readBody(request)); }
      catch { return reply({ error: "Invalid teaching request" }, 400); }
      if (!await deps.authorize(subject, input.lessonId)) return reply({ error: "Lesson access denied" }, 403);
      const entries = ingestAcademy("2026-11-28T00:00:00.000Z");
      const lesson = entries.find(entry => entry.id === input.lessonId);
      if (!lesson) return reply({ error: "Published lesson required" }, 422);
      const plan = await tutor({ query: input.question, knowledgeId: lesson.id }, { knowledge: new LocalKnowledgeRetriever(entries) });
      if (plan.status !== "grounded") return reply({ error: "Outside educational scope" }, 422);
      const compressed = compressKnowledgeExcerpts(
        plan.excerpts.map(p => ({ id: p.sourceId, text: p.text })),
        { maxExcerpts: 4, maxChars: 2400 },
      );
      const sources = compressed.excerpts.map(p => ({ id: p.id, text: p.text }));
      if (JSON.stringify(sources).length > 12000) return unavailable();
      // Conservative input ceiling; M9.5 budget adapter enforces allocation when wired as quota.
      if (!await deps.quota.reserve({ subject: subject.id, requestId: crypto.randomUUID(), maxInputTokens: 16000, maxOutputTokens: 600 }))
        return reply({ mode: "unavailable", error: "Live teaching limit reached. Use offline teaching." }, 429);
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const result = await Promise.race([deps.provider.generate({ question: input.question, sources }, controller.signal),
          new Promise<never>((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new Error("Timeout")); }, 15000); })]);
        const answer = generated.parse(result.answer);
        if (answer.sourceIds.some(id => !sources.some(s => s.id === id)) || !await deps.validateOutput(answer, sources.map(s => s.id))) return unavailable();
        return reply(browserTeachingAnswer.parse({ mode: "live", explanation: answer.explanation, followUpQuestion: answer.followUpQuestion,
          citations: answer.sourceIds.map(sourceId => ({ sourceId, href: lesson.source.href, version: lesson.version })) }));
      } finally { controller.abort(); clearTimeout(timer); }
    } catch { return unavailable(); }
  };
}

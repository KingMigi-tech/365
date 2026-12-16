import type { TutorRequest, TutorResponse } from "../contracts";
import { getBrowserMemoryStore, type ShortTermContext } from "../memory";
import { teachOffline, type TeachOfflineOptions } from "../offline-session";
import type { MentorContext } from "../product-context";
import { resolveMentorAnswer } from "../research/resolve";
import type { ResearchOrchestrator } from "../research/orchestrator";
import type { MentorFeatureFlags } from "./flags";
import { DEFAULT_MENTOR_FEATURE_FLAGS } from "./flags";
import { MENTOR_READ_ONLY_DISCLOSURE } from "./safety";

export type MentorAskInput = {
  request: TutorRequest;
  context: MentorContext;
  shortTerm?: ShortTermContext;
  /** Server-only: optional research orchestrator when flags.webResearch is true. */
  research?: ResearchOrchestrator;
  conversationId?: string;
};

export type MentorAskResult = {
  reply: TutorResponse;
  mode: "offline" | "web_research" | "disabled";
  flags: MentorFeatureFlags;
  environment: {
    area: MentorContext["area"];
    identity: string;
    lessonId?: string;
    factCount: number;
  };
};

function withIntegrationNotes(reply: TutorResponse, extras: string[]): TutorResponse {
  return {
    ...reply,
    limitations: [...reply.limitations, ...extras].slice(0, 12),
  };
}

/**
 * Unified Mentor entry used by Lab (dedicated), Academy (floating) and Life (floating).
 * Preserves offline RAG + opt-in memory; research stays fail-closed unless wired and flagged.
 */
export function createMentorService(flags: MentorFeatureFlags = DEFAULT_MENTOR_FEATURE_FLAGS) {
  async function ask(input: MentorAskInput): Promise<MentorAskResult> {
    if (!flags.mentorEnabled || !flags.knowledgeRetrieval) {
      const reply: TutorResponse = {
        status: "insufficient_knowledge", action: "explain", knowledgeId: null,
        message: "Mentor teaching is disabled by configuration.", excerpts: [], citations: [],
        question: null, feedback: null, limitations: [], nextCursor: 0,
        gameContext: null, usage: null, provider: "disabled", fallback: false, latencyMs: 0,
      };
      return {
        reply: withIntegrationNotes(reply, [
          "Mentor is disabled by feature flag.",
          MENTOR_READ_ONLY_DISCLOSURE,
        ]),
        mode: "disabled",
        flags,
        environment: {
          area: input.context.area,
          identity: input.context.identity,
          lessonId: input.context.lessonId,
          factCount: input.context.facts.length,
        },
      };
    }

    const memoryOptions: TeachOfflineOptions = {};
    if (flags.memory) {
      const store = getBrowserMemoryStore();
      const envelope = store.getEnvelope();
      if (envelope.consent?.enabled) {
        memoryOptions.memory = store;
        memoryOptions.subjectId = envelope.subjectId;
      }
    }
    if (input.shortTerm) memoryOptions.shortTerm = input.shortTerm;

    if (flags.webResearch && input.research) {
      const resolved = await resolveMentorAnswer(input.request, input.context, {
        ...memoryOptions,
        research: input.research,
        conversationId: input.conversationId,
      });
      return {
        reply: withIntegrationNotes(resolved.local, [
          MENTOR_READ_ONLY_DISCLOSURE,
          resolved.mode === "web_research"
            ? "live_web evidence is separate from Academy curriculum citations."
            : "Web research was considered but local knowledge or policy kept the answer offline.",
        ]),
        mode: resolved.mode === "web_research" ? "web_research" : "offline",
        flags,
        environment: {
          area: input.context.area,
          identity: input.context.identity,
          lessonId: input.context.lessonId,
          factCount: input.context.facts.length,
        },
      };
    }

    const reply = await teachOffline(input.request, input.context, memoryOptions);
    const notes = [MENTOR_READ_ONLY_DISCLOSURE];
    if (!flags.webResearch) notes.push("Controlled web research is off in this environment.");
    if (!flags.videoResearch) notes.push("Authorized video research is off in this environment.");
    if (!flags.liveTeaching) notes.push("Live teaching remains unavailable until separately activated.");

    return {
      reply: withIntegrationNotes(reply, notes),
      mode: "offline",
      flags,
      environment: {
        area: input.context.area,
        identity: input.context.identity,
        lessonId: input.context.lessonId,
        factCount: input.context.facts.length,
      },
    };
  }

  return {
    flags,
    ask,
    /** Surfaces for dashboards — never mutators. */
    links: {
      budget: flags.budgetDashboard ? "/mentor/resources" : null,
      evaluation: flags.evaluationDashboard ? "/mentor/evaluation" : null,
      discoveryFeedback: flags.feedback ? "/feedback" : null,
    },
  };
}

export type MentorService = ReturnType<typeof createMentorService>;

let browserService: MentorService | null = null;

/** Browser singleton using public defaults (overridable via /api/mentor/flags). */
export function getBrowserMentorService(flags?: MentorFeatureFlags) {
  if (flags) {
    browserService = createMentorService(flags);
    return browserService;
  }
  if (!browserService) browserService = createMentorService(DEFAULT_MENTOR_FEATURE_FLAGS);
  return browserService;
}

export function resetBrowserMentorServiceForTests() {
  browserService = null;
}

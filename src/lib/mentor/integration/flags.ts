import { z } from "zod";

/**
 * Public Mentor feature flags for UI and fail-closed routing.
 * Secrets never appear here. Server-only enablement still requires matching env gates
 * (e.g. MENTOR_RESEARCH_ENABLED) before any provider spend.
 */
export const mentorFeatureFlagsSchema = z.object({
  mentorEnabled: z.boolean(),
  memory: z.boolean(),
  knowledgeRetrieval: z.boolean(),
  webResearch: z.boolean(),
  videoResearch: z.boolean(),
  liveTeaching: z.boolean(),
  budgetDashboard: z.boolean(),
  evaluationDashboard: z.boolean(),
  feedback: z.boolean(),
}).strict();

export type MentorFeatureFlags = z.infer<typeof mentorFeatureFlagsSchema>;

/** Safe defaults for The Journey web app — research/live remain off until founder approval. */
export const DEFAULT_MENTOR_FEATURE_FLAGS: MentorFeatureFlags = {
  mentorEnabled: true,
  memory: true,
  knowledgeRetrieval: true,
  webResearch: false,
  videoResearch: false,
  liveTeaching: false,
  budgetDashboard: true,
  evaluationDashboard: true,
  feedback: true,
};

export function mentorFeatureFlagsFromEnv(
  env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): MentorFeatureFlags {
  const bool = (key: string, fallback: boolean) => {
    const raw = env[key];
    if (raw === undefined) return fallback;
    return raw === "true" || raw === "1";
  };
  return mentorFeatureFlagsSchema.parse({
    mentorEnabled: bool("NEXT_PUBLIC_MENTOR_ENABLED", DEFAULT_MENTOR_FEATURE_FLAGS.mentorEnabled),
    memory: bool("NEXT_PUBLIC_MENTOR_MEMORY", DEFAULT_MENTOR_FEATURE_FLAGS.memory),
    knowledgeRetrieval: bool("NEXT_PUBLIC_MENTOR_KNOWLEDGE", DEFAULT_MENTOR_FEATURE_FLAGS.knowledgeRetrieval),
    // Public UI may advertise research only when both public + server gates allow.
    webResearch: bool("NEXT_PUBLIC_MENTOR_WEB_RESEARCH", false) && bool("MENTOR_RESEARCH_ENABLED", false),
    videoResearch: bool("NEXT_PUBLIC_MENTOR_VIDEO_RESEARCH", false) && bool("MENTOR_VIDEO_RESEARCH_ENABLED", false),
    liveTeaching: bool("NEXT_PUBLIC_MENTOR_LIVE", false) && bool("MENTOR_BROWSER_ENABLED", false),
    budgetDashboard: bool("NEXT_PUBLIC_MENTOR_BUDGET_UI", DEFAULT_MENTOR_FEATURE_FLAGS.budgetDashboard),
    evaluationDashboard: bool("NEXT_PUBLIC_MENTOR_EVAL_UI", DEFAULT_MENTOR_FEATURE_FLAGS.evaluationDashboard),
    feedback: bool("NEXT_PUBLIC_MENTOR_FEEDBACK", DEFAULT_MENTOR_FEATURE_FLAGS.feedback),
  });
}

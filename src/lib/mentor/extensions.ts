import type { KnowledgeRetriever } from "./retrieval";
import type { CurrentFactsSearch } from "./web-evidence";
import type { MemoryExport, MemoryRecord } from "./memory/schema";

/**
 * Opt-in learner memory. Identity and permission come from verified consent and subject,
 * never from chat text. Implementations must isolate subjects and never return the full
 * database to a model — only a bounded relevant subset.
 */
export interface ConsentedLearnerMemory {
  readPreferences(subject: string, consent: { enabled: true; version: string }): Promise<{
    difficulty: "beginner" | "intermediate";
    objectiveIds: readonly string[];
  } | null>;
  retrieveRelevant?(subject: string, query: string, limit?: number): Promise<readonly MemoryRecord[]>;
  exportAll?(subject: string): Promise<MemoryExport>;
  revokeAndErase(subject: string): Promise<void>;
}

export interface MentorExtensions {
  memory?: ConsentedLearnerMemory;
  /** Active reviewed revisions prepared through updates.server; withdrawn revisions excluded. */
  knowledge?: KnowledgeRetriever;
  /** Separate live_web evidence, never silently merged with published Academy citations. */
  search?: CurrentFactsSearch;
}

import type { KnowledgeRetriever } from "./retrieval";
import type { CurrentFactsSearch } from "./web-evidence";
import type { MemoryExport, MemoryRecord } from "./memory/schema";
import type { VideoResearchFinding } from "./video/schema";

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

/**
 * Content-ops multimodal research over pre-registered authorized assets only.
 * Must never accept arbitrary learner YouTube URLs or claim visual viewing from transcripts.
 */
export interface MultimodalResearch {
  describeAsset(assetId: string, signal: AbortSignal): Promise<VideoResearchFinding | null>;
}

/** Future durable reviewed knowledge beyond the in-repo Academy ingest. */
export interface PersistentKnowledgeStore {
  /** Return only review-approved revisions; withdrawn digests must be excluded. */
  getReviewedEntry(id: string): Promise<{ id: string; version: string; digest: string } | null>;
}

export interface MentorExtensions {
  memory?: ConsentedLearnerMemory;
  /** Active reviewed revisions prepared through updates.server; withdrawn revisions excluded. */
  knowledge?: KnowledgeRetriever;
  persistentKnowledge?: PersistentKnowledgeStore;
  /** Separate live_web evidence, never silently merged with published Academy citations. */
  search?: CurrentFactsSearch;
  /** Authorized media summaries — unset until a reviewed video worker is wired. */
  multimodal?: MultimodalResearch;
}

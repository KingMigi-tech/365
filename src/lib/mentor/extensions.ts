import type { KnowledgeRetriever } from "./retrieval";
import type { CurrentFactsSearch } from "./web-evidence";

/** Future composition contracts only. M2 supplies none of these services by default. */
export interface ConsentedLearnerMemory {
  /** Server-verified consent; never derive identity or permission from chat. */
  readPreferences(
    subject: string,
    consent: { enabled: true; version: string },
  ): Promise<{
    difficulty: "beginner" | "intermediate";
    objectiveIds: readonly string[];
  } | null>;
  revokeAndErase(subject: string): Promise<void>;
}

/** Future durable reviewed knowledge beyond the in-repo Academy ingest. */
export interface PersistentKnowledgeStore {
  /** Return only review-approved revisions; withdrawn digests must be excluded. */
  getReviewedEntry(id: string): Promise<{ id: string; version: string; digest: string } | null>;
}

/**
 * Future multimodal research over a reviewed media corpus.
 * Do not point this at an unknown public video repository.
 */
export interface MultimodalResearch {
  /** Asset IDs must resolve inside an approved, licensed corpus with retention policy. */
  describeAsset(
    assetId: string,
    signal: AbortSignal,
  ): Promise<{ kind: "reviewed_media"; summary: string; sourceIds: readonly string[] }>;
}

export interface MentorExtensions {
  memory?: ConsentedLearnerMemory;
  /** Active reviewed revisions prepared through updates.server; withdrawn revisions excluded. */
  knowledge?: KnowledgeRetriever;
  persistentKnowledge?: PersistentKnowledgeStore;
  /** Separate live_web evidence, never silently merged with published Academy citations. */
  search?: CurrentFactsSearch;
  multimodal?: MultimodalResearch;
}

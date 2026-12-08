import type { AuthorizedVideoAsset, EvidenceModality, FrameObservation, TranscriptSegment } from "./schema";

export type VideoProviderExtraction = {
  modalityUsed: EvidenceModality;
  modelIds: string[];
  transcript: {
    available: boolean;
    segments: TranscriptSegment[];
    language: string | null;
  };
  frameObservations: FrameObservation[];
  rawNotes: string[];
};

/**
 * Provider-independent video extraction seam.
 * Implementations may wrap captions APIs, frame samplers, or multimodal models.
 * They must declare modalityUsed honestly — transcript_only must not claim visual facts.
 */
export interface VideoResearchProvider {
  readonly id: string;
  readonly supportedModalities: readonly EvidenceModality[];
  extract(
    asset: AuthorizedVideoAsset,
    options: { preferredModality?: EvidenceModality; signal: AbortSignal },
  ): Promise<VideoProviderExtraction>;
}

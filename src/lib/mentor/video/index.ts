export { viewingDisclosureFor, canClaimVisualFacts } from "./disclosure";
export { assertNotOpenLearnerYoutubeUrl, scanVideoText } from "./safety";
export { createVideoAssetRegistry, type VideoAssetRegistry } from "./registry";
export { createVideoResearchCache, type VideoResearchCache } from "./cache";
export { createMockVideoProvider } from "./mock-provider";
export { analyzeExtraction } from "./analyze";
export {
  approveVideoFinding,
  ingestApprovedVideoFinding,
  proposeFromVideoFinding,
} from "./proposals";
export {
  createVideoResearchOrchestrator,
  type VideoResearchOrchestrator,
  type VideoResearchOrchestratorOptions,
} from "./orchestrator";
export type { VideoResearchProvider, VideoProviderExtraction } from "./provider";
export {
  VIDEO_DEFAULT_TOKEN_ESTIMATE,
  VIDEO_MAX_PROVIDER_CALLS,
  authorizedVideoAssetSchema,
  videoResearchFindingSchema,
  type AuthorizedVideoAsset,
  type EvidenceModality,
  type VideoResearchFinding,
  type VideoClaim,
  type EducationalConcept,
} from "./schema";

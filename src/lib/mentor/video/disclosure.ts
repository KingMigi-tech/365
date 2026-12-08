import type { EvidenceModality } from "./schema";

/**
 * Honest disclosure for tutors and UI. Transcript processing must never be
 * described as having watched the video.
 */
export function viewingDisclosureFor(modality: EvidenceModality): string {
  switch (modality) {
    case "metadata_only":
      return "Mentor used authorized video metadata only. It did not watch the video or read a transcript.";
    case "transcript_only":
      return "Mentor analyzed an authorized transcript/captions only. It did not watch the video or inspect frames.";
    case "visual_frames":
      return "Mentor inspected authorized sampled frames plus available transcript evidence. Frame sampling can miss events.";
    case "multimodal_video_model":
      return "Mentor used a multimodal video model on an authorized asset. Model observations remain untrusted evidence, not proof.";
    default:
      return "Mentor did not claim visual viewing for this asset.";
  }
}

export function canClaimVisualFacts(modality: EvidenceModality): boolean {
  return modality === "visual_frames" || modality === "multimodal_video_model";
}

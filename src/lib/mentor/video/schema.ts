import { z } from "zod";

/** How Mentor obtained evidence — never conflate transcript-only with having watched video. */
export const evidenceModalities = [
  "metadata_only",
  "transcript_only",
  "visual_frames",
  "multimodal_video_model",
] as const;

export type EvidenceModality = (typeof evidenceModalities)[number];

export const assetLicenses = [
  "owned",
  "licensed",
  "public-domain",
  "fair-use-review",
] as const;

export type AssetLicense = (typeof assetLicenses)[number];

export const authorizedVideoAssetSchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(300),
  /** Private blob, licensed URI, or registry pointer — never an arbitrary learner YouTube paste. */
  uri: z.string().min(1).max(2000),
  platform: z.enum(["journey_owned", "youtube_authorized", "vimeo_authorized", "other_authorized"]),
  license: z.enum(assetLicenses),
  permissionRecordId: z.string().min(1).max(120),
  durationSec: z.number().positive().max(86_400),
  contentDigest: z.string().min(16).max(128),
  publishedAt: z.iso.datetime().nullable(),
  channelOrOwner: z.string().max(200).nullable(),
  allowedModalities: z.array(z.enum(evidenceModalities)).min(1).max(4),
}).strict();

export type AuthorizedVideoAsset = z.infer<typeof authorizedVideoAssetSchema>;

export const transcriptSegmentSchema = z.object({
  startSec: z.number().nonnegative(),
  endSec: z.number().nonnegative(),
  text: z.string().max(2000),
}).strict();

export type TranscriptSegment = z.infer<typeof transcriptSegmentSchema>;

export const frameObservationSchema = z.object({
  timestampSec: z.number().nonnegative(),
  observation: z.string().max(1000),
  kind: z.enum(["chart", "demonstration", "slide_text", "other"]),
}).strict();

export type FrameObservation = z.infer<typeof frameObservationSchema>;

export const educationalConceptSchema = z.object({
  id: z.string().min(1).max(120),
  label: z.string().max(200),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  explanation: z.string().max(2000),
  sourceModality: z.enum(evidenceModalities),
  timestamps: z.array(z.object({
    startSec: z.number().nonnegative(),
    endSec: z.number().nonnegative(),
    note: z.string().max(240),
  }).strict()).max(8),
}).strict();

export type EducationalConcept = z.infer<typeof educationalConceptSchema>;

export const videoClaimSchema = z.object({
  id: z.string().min(1).max(80),
  claim: z.string().max(500),
  kind: z.enum(["definition", "example", "procedure", "warning", "market_opinion", "current_fact"]),
  sourceModality: z.enum(evidenceModalities),
  timestampSec: z.number().nonnegative().nullable(),
  requiresExternalVerification: z.boolean(),
  webVerificationStatus: z.enum([
    "not_requested",
    "supported",
    "contested",
    "outdated",
    "insufficient",
    "blocked",
  ]),
  webCitationUrls: z.array(z.string().url()).max(6),
  notes: z.array(z.string().max(240)).max(6),
}).strict();

export type VideoClaim = z.infer<typeof videoClaimSchema>;

export const videoResearchFindingSchema = z.object({
  schemaVersion: z.literal("journey.video-research.v1"),
  jobId: z.string().min(1).max(120),
  asset: authorizedVideoAssetSchema,
  engine: z.object({
    providerId: z.string().min(1).max(80),
    /** Declared capability used for this run — drives honesty of “watched” language. */
    modalityUsed: z.enum(evidenceModalities),
    modelIds: z.array(z.string().max(120)).max(6),
    processedAt: z.iso.datetime(),
    watchSkillReference: z.string().max(80).nullable(),
  }).strict(),
  metadata: z.object({
    title: z.string().max(300),
    durationSec: z.number().positive(),
    publishedAt: z.iso.datetime().nullable(),
    channelOrOwner: z.string().max(200).nullable(),
  }).strict(),
  transcript: z.object({
    available: z.boolean(),
    segments: z.array(transcriptSegmentSchema).max(400),
    language: z.string().max(16).nullable(),
  }).strict(),
  concepts: z.array(educationalConceptSchema).max(40),
  chartExplanations: z.array(z.object({
    timestampSec: z.number().nonnegative(),
    summary: z.string().max(800),
    sourceModality: z.enum(evidenceModalities),
  }).strict()).max(20),
  demonstrations: z.array(z.object({
    timestampSec: z.number().nonnegative(),
    summary: z.string().max(800),
    sourceModality: z.enum(evidenceModalities),
  }).strict()).max(20),
  frameObservations: z.array(frameObservationSchema).max(100),
  claims: z.array(videoClaimSchema).max(40),
  /** Explicit honesty string for UI / tutor limitations. */
  viewingDisclosure: z.string().max(500),
  cached: z.boolean(),
  limitations: z.array(z.string().max(300)).max(16),
  safety: z.object({
    promptInjectionFlags: z.array(z.string().max(200)).max(20),
    financialAdviceFlags: z.array(z.string().max(200)).max(20),
  }).strict(),
  approval: z.object({
    status: z.enum(["pending", "approved", "rejected"]),
    reviewer: z.string().max(120).nullable(),
    reviewedAt: z.iso.datetime().nullable(),
    reason: z.string().max(500).nullable(),
  }).strict(),
  usage: z.object({
    researchTokens: z.number().int().nonnegative(),
    reservedWeightedUnits: z.number().int().nonnegative(),
  }).strict(),
}).strict();

export type VideoResearchFinding = z.infer<typeof videoResearchFindingSchema>;

export const VIDEO_DEFAULT_TOKEN_ESTIMATE = 2_000;
export const VIDEO_MAX_PROVIDER_CALLS = 2;

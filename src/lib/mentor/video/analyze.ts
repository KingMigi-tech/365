import { canClaimVisualFacts, viewingDisclosureFor } from "./disclosure";
import { scanVideoText } from "./safety";
import type { VideoProviderExtraction } from "./provider";
import type {
  AuthorizedVideoAsset,
  EducationalConcept,
  VideoClaim,
  VideoResearchFinding,
} from "./schema";

const CONCEPT_CUES: Array<{ id: string; label: string; pattern: RegExp; level: EducationalConcept["level"] }> = [
  { id: "candlestick", label: "Candlestick basics", pattern: /candlestick|wick|open.?high.?low.?close|\bohlc\b/i, level: "beginner" },
  { id: "support-resistance", label: "Support and resistance", pattern: /support|resistance|breakout/i, level: "intermediate" },
  { id: "risk", label: "Risk management", pattern: /stop[- ]loss|position size|risk/i, level: "beginner" },
  { id: "diversification", label: "Diversification", pattern: /diversif/i, level: "beginner" },
];

const CLAIM_CUES: Array<{ kind: VideoClaim["kind"]; pattern: RegExp; verify: boolean }> = [
  { kind: "current_fact", pattern: /\b(today|current|as of|rate|yield|cpi|fed)\b/i, verify: true },
  { kind: "market_opinion", pattern: /\b(will (rise|fall)|guaranteed|sure thing|buy now)\b/i, verify: true },
  { kind: "definition", pattern: /\b(is defined as|means that|refers to)\b/i, verify: false },
  { kind: "procedure", pattern: /\b(step \d|first,? then|how to)\b/i, verify: false },
  { kind: "warning", pattern: /\b(risk|warning|never invest|can lose)\b/i, verify: false },
];

export function analyzeExtraction(input: {
  asset: AuthorizedVideoAsset;
  extraction: VideoProviderExtraction;
  jobId: string;
  providerId: string;
  processedAt: string;
  usage: { researchTokens: number; reservedWeightedUnits: number };
  cached?: boolean;
}): Omit<VideoResearchFinding, "claims"> & { claims: VideoClaim[] } {
  const modality = input.asset.allowedModalities.includes(input.extraction.modalityUsed)
    ? input.extraction.modalityUsed
    : input.asset.allowedModalities.includes("transcript_only") ? "transcript_only" : "metadata_only";
  const validTime = (value: number) => Number.isFinite(value) && value >= 0 && value <= input.asset.durationSec;
  if (input.extraction.transcript.segments.some(segment => !validTime(segment.startSec) || !validTime(segment.endSec) || segment.endSec < segment.startSec)
    || input.extraction.frameObservations.some(frame => !validTime(frame.timestampSec))) throw new Error("Video timestamp outside authorized duration");
  const visualOk = canClaimVisualFacts(modality);
  const promptInjectionFlags: string[] = [];
  const financialAdviceFlags: string[] = [];

  const transcriptText = input.extraction.transcript.segments.map(segment => segment.text).join(" ");
  const scannedTranscript = scanVideoText(transcriptText);
  promptInjectionFlags.push(...scannedTranscript.promptInjectionFlags);
  financialAdviceFlags.push(...scannedTranscript.financialAdviceFlags);

  const concepts: EducationalConcept[] = [];
  for (const cue of CONCEPT_CUES) {
    const hit = input.extraction.transcript.segments.find(segment => cue.pattern.test(segment.text));
    if (!hit) continue;
    concepts.push({
      id: cue.id,
      label: cue.label,
      level: cue.level,
      explanation: hit.text.split(/(?<=[.!?])\s+/).filter(sentence => {
        const scan = scanVideoText(sentence);
        return !scan.financialAdviceFlags.length && !scan.promptInjectionFlags.length;
      }).join(" ").slice(0, 500) || "Concept requires review before teaching.",
      sourceModality: "transcript_only",
      timestamps: [{ startSec: hit.startSec, endSec: hit.endSec, note: "Transcript cue" }],
    });
  }

  const chartExplanations = [];
  const demonstrations = [];
  const frameObservations = [];

  if (visualOk) {
    for (const frame of input.extraction.frameObservations) {
      const scanned = scanVideoText(frame.observation);
      promptInjectionFlags.push(...scanned.promptInjectionFlags);
      financialAdviceFlags.push(...scanned.financialAdviceFlags);
      frameObservations.push({
        timestampSec: frame.timestampSec,
        observation: scanned.cleaned.slice(0, 1000),
        kind: frame.kind,
      });
      if (frame.kind === "chart") {
        chartExplanations.push({
          timestampSec: frame.timestampSec,
          summary: scanned.cleaned.slice(0, 800),
          sourceModality: modality,
        });
      }
      if (frame.kind === "demonstration") {
        demonstrations.push({
          timestampSec: frame.timestampSec,
          summary: scanned.cleaned.slice(0, 800),
          sourceModality: modality,
        });
      }
    }
  }

  if (!visualOk) {
    // Keep transcript-derived chart talk labeled as transcript, not visual.
    for (const segment of input.extraction.transcript.segments) {
      if (/chart|candlestick|moving average/i.test(segment.text)) {
        chartExplanations.push({
          timestampSec: segment.startSec,
          summary: `Transcript describes a chart concept: ${scanVideoText(segment.text).cleaned.slice(0, 400)}`,
          sourceModality: "transcript_only" as const,
        });
      }
    }
  }

  const claims: VideoClaim[] = [];
  for (const [index, segment] of input.extraction.transcript.segments.entries()) {
    for (const cue of CLAIM_CUES) {
      if (!cue.pattern.test(segment.text)) continue;
      claims.push({
        id: `claim-${index}-${cue.kind}`,
        claim: scanVideoText(segment.text).cleaned.slice(0, 500),
        kind: cue.kind,
        sourceModality: "transcript_only",
        timestampSec: segment.startSec,
        requiresExternalVerification: cue.verify,
        webVerificationStatus: "not_requested",
        webCitationUrls: [],
        notes: cue.verify ? ["Requires web verification before teaching as fact"] : [],
      });
    }
  }

  const limitations = [
    viewingDisclosureFor(modality),
    ...input.extraction.rawNotes,
  ];
  if (!visualOk) {
    limitations.push("Visual demonstrations and on-screen chart details were not established from pixels.");
  }
  if (!input.extraction.transcript.available) {
    limitations.push("No transcript/captions were available for this run.");
  }

  return {
    schemaVersion: "journey.video-research.v1",
    jobId: input.jobId,
    asset: input.asset,
    engine: {
      providerId: input.providerId,
      modalityUsed: modality,
      modelIds: input.extraction.modelIds,
      processedAt: input.processedAt,
      watchSkillReference: null,
    },
    metadata: {
      title: input.asset.title,
      durationSec: input.asset.durationSec,
      publishedAt: input.asset.publishedAt,
      channelOrOwner: input.asset.channelOrOwner,
    },
    transcript: {
      available: input.extraction.transcript.available,
      segments: input.extraction.transcript.segments.map(segment => ({
        ...segment,
        text: scanVideoText(segment.text).cleaned,
      })),
      language: input.extraction.transcript.language,
    },
    concepts: concepts.slice(0, 40),
    chartExplanations: chartExplanations.slice(0, 20),
    demonstrations: demonstrations.slice(0, 20),
    frameObservations: frameObservations.slice(0, 100),
    claims: claims.slice(0, 40),
    viewingDisclosure: viewingDisclosureFor(modality),
    cached: Boolean(input.cached),
    limitations: [...new Set(limitations)].slice(0, 16),
    safety: {
      promptInjectionFlags: [...new Set(promptInjectionFlags)].slice(0, 20),
      financialAdviceFlags: [...new Set(financialAdviceFlags)].slice(0, 20),
    },
    approval: {
      status: "pending",
      reviewer: null,
      reviewedAt: null,
      reason: null,
    },
    usage: input.usage,
  };
}

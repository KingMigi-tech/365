import type { TokenBudgetManager } from "../budget/manager";
import type { ResearchOrchestrator } from "../research/orchestrator";
import { analyzeExtraction } from "./analyze";
import type { VideoResearchCache } from "./cache";
import { createVideoResearchCache } from "./cache";
import { viewingDisclosureFor } from "./disclosure";
import type { VideoResearchProvider } from "./provider";
import type { VideoAssetRegistry } from "./registry";
import { assertNotOpenLearnerYoutubeUrl } from "./safety";
import {
  VIDEO_DEFAULT_TOKEN_ESTIMATE,
  VIDEO_MAX_PROVIDER_CALLS,
  videoResearchFindingSchema,
  type EvidenceModality,
  type VideoResearchFinding,
} from "./schema";

export type VideoResearchOrchestratorOptions = {
  registry: VideoAssetRegistry;
  provider: VideoResearchProvider;
  budget: TokenBudgetManager;
  cache?: VideoResearchCache;
  webResearch?: ResearchOrchestrator;
  enabled?: boolean;
  now?: () => number;
  tokenEstimate?: number;
};

/**
 * Authorized-asset video research pipeline. Does not install or call bradautomates/claude-video.
 * Cross-checks verification-needing claims through the M9.3 web research seam when provided.
 */
export function createVideoResearchOrchestrator(options: VideoResearchOrchestratorOptions) {
  const enabled = options.enabled ?? false;
  const cache = options.cache ?? createVideoResearchCache();
  const tokenEstimate = options.tokenEstimate ?? VIDEO_DEFAULT_TOKEN_ESTIMATE;
  const now = options.now ?? Date.now;

  async function researchAsset(input: {
    assetId: string;
    requestId: string;
    preferredModality?: EvidenceModality;
    conversationId?: string;
    signal?: AbortSignal;
  }): Promise<VideoResearchFinding> {
    let providerCalls = 0;
    const openUrl = assertNotOpenLearnerYoutubeUrl(input.assetId);
    if (!openUrl.ok) {
      throw new Error(openUrl.reason);
    }

    const asset = options.registry.require(input.assetId);

    if (!enabled) {
      return videoResearchFindingSchema.parse({
        schemaVersion: "journey.video-research.v1",
        jobId: input.requestId,
        asset,
        engine: {
          providerId: options.provider.id,
          modalityUsed: "metadata_only",
          modelIds: [],
          processedAt: new Date(now()).toISOString(),
          watchSkillReference: null,
        },
        metadata: {
          title: asset.title,
          durationSec: asset.durationSec,
          publishedAt: asset.publishedAt,
          channelOrOwner: asset.channelOrOwner,
        },
        transcript: { available: false, segments: [], language: null },
        concepts: [],
        chartExplanations: [],
        demonstrations: [],
        frameObservations: [],
        claims: [],
        viewingDisclosure: viewingDisclosureFor("metadata_only"),
        cached: false,
        limitations: [
          "Video research is disabled until MENTOR_VIDEO_RESEARCH_ENABLED=true after founder review.",
          "bradautomates/claude-video is not installed in this application.",
        ],
        safety: { promptInjectionFlags: [], financialAdviceFlags: [] },
        approval: { status: "pending", reviewer: null, reviewedAt: null, reason: null },
        usage: { researchTokens: 0, reservedWeightedUnits: 0 },
      });
    }

    const cached = cache.get(asset.contentDigest);
    if (cached && asset.allowedModalities.includes(cached.engine.modalityUsed)) {
      await options.budget.recordCacheHit({
        cacheHit: cache.receipt(asset.contentDigest),
        feature: "research",
        avoidedInputTokens: Math.floor(tokenEstimate * 0.7),
        avoidedOutputTokens: Math.floor(tokenEstimate * 0.3),
        conversationId: input.conversationId,
      });
      return { ...cached, asset, jobId: input.requestId, metadata: { ...cached.metadata, title: asset.title, channelOrOwner: asset.channelOrOwner } };
    }

    const reserved = await options.budget.reserve({
      requestId: input.requestId,
      feature: "research",
      conversationId: input.conversationId,
      maxInputTokens: 0,
      maxOutputTokens: 0,
      researchTokens: tokenEstimate,
    });
    if (!reserved.ok) {
      throw new Error(`Video research budget refused: ${reserved.reason}`);
    }

    try {
      if (providerCalls >= VIDEO_MAX_PROVIDER_CALLS) {
        throw new Error("Video provider call limit exceeded for this job");
      }
      providerCalls += 1;
      const signal = input.signal ?? new AbortController().signal;
      const extraction = await options.provider.extract(asset, {
        preferredModality: input.preferredModality,
        signal,
      });

      let finding = analyzeExtraction({
        asset,
        extraction,
        jobId: input.requestId,
        providerId: options.provider.id,
        processedAt: new Date(now()).toISOString(),
        usage: {
          researchTokens: tokenEstimate,
          reservedWeightedUnits: reserved.weightedReserved,
        },
      });

      if (options.webResearch) {
        const claims = [];
        for (const claim of finding.claims) {
          if (!claim.requiresExternalVerification) {
            claims.push(claim);
            continue;
          }
          const web = await options.webResearch.run({
            question: claim.claim,
            requestId: `${input.requestId}-web-${claim.id}`,
            conversationId: input.conversationId,
            localGrounded: false,
            localHitCount: 0,
            signal,
          });
          const webVerificationStatus =
            web.status === "grounded" ? "supported" as const
              : web.status === "contested" ? "contested" as const
                : web.status === "budget_exhausted" || web.status === "blocked" ? "blocked" as const
                  : "insufficient" as const;
          claims.push({
            ...claim,
            webVerificationStatus,
            webCitationUrls: web.citations.map(citation => citation.url).slice(0, 6),
            notes: [...claim.notes, ...web.limitations.slice(0, 2)],
          });
        }
        finding = { ...finding, claims };
      }

      const parsed = videoResearchFindingSchema.parse(finding);
      cache.set(parsed);
      await options.budget.commit(reserved.reservationId, {
        inputTokens: 0,
        outputTokens: 0,
        researchTokens: tokenEstimate,
      });
      return parsed;
    } catch (error) {
      await options.budget.commit(reserved.reservationId, {
        inputTokens: 0,
        outputTokens: 0,
        researchTokens: tokenEstimate,
      });
      throw error;
    }
  }

  return {
    researchAsset,
    cache,
  };
}

export type VideoResearchOrchestrator = ReturnType<typeof createVideoResearchOrchestrator>;

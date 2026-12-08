import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createTokenBudgetManager } from "../budget";
import { createKnowledgeCorpus } from "../rag";
import { createMockResearchProvider, createResearchOrchestrator } from "../research";
import {
  approveVideoFinding,
  assertNotOpenLearnerYoutubeUrl,
  canClaimVisualFacts,
  createMockVideoProvider,
  createVideoAssetRegistry,
  createVideoResearchCache,
  createVideoResearchOrchestrator,
  ingestApprovedVideoFinding,
  viewingDisclosureFor,
  type AuthorizedVideoAsset,
} from "./index";

function asset(overrides: Partial<AuthorizedVideoAsset> = {}): AuthorizedVideoAsset {
  const title = overrides.title ?? "Owned candlestick lesson";
  return {
    id: overrides.id ?? "asset-candle-1",
    title,
    uri: overrides.uri ?? "https://cdn.example.invalid/owned/candle.mp4",
    platform: overrides.platform ?? "journey_owned",
    license: overrides.license ?? "owned",
    permissionRecordId: overrides.permissionRecordId ?? "perm-001",
    durationSec: overrides.durationSec ?? 90,
    contentDigest: overrides.contentDigest
      ?? createHash("sha256").update(title).digest("hex"),
    publishedAt: overrides.publishedAt ?? "2026-01-10T00:00:00.000Z",
    channelOrOwner: overrides.channelOrOwner ?? "The Journey",
    allowedModalities: overrides.allowedModalities ?? ["transcript_only", "visual_frames"],
  };
}

describe("M9.4 video research policy", () => {
  it("rejects arbitrary learner YouTube URLs and distinguishes transcript from visual viewing", () => {
    expect(assertNotOpenLearnerYoutubeUrl("https://www.youtube.com/watch?v=dQw4w9wgxcq").ok).toBe(false);
    expect(assertNotOpenLearnerYoutubeUrl("asset-candle-1").ok).toBe(true);
    expect(viewingDisclosureFor("transcript_only")).toMatch(/did not watch/i);
    expect(viewingDisclosureFor("visual_frames")).toMatch(/sampled frames/i);
    expect(canClaimVisualFacts("transcript_only")).toBe(false);
    expect(canClaimVisualFacts("multimodal_video_model")).toBe(true);
  });
});

describe("M9.4 video research orchestrator", () => {
  it("extracts metadata, transcript concepts, charts and claims without claiming to watch on transcript_only", async () => {
    const registry = createVideoAssetRegistry([asset()]);
    const budget = createTokenBudgetManager({
      researchEnabled: true,
      freeModelAllowanceWeight: 1,
      rateLimitPerMinute: 40,
    });
    const orchestrator = createVideoResearchOrchestrator({
      registry,
      provider: createMockVideoProvider("transcript_only"),
      budget,
      enabled: true,
      tokenEstimate: 100,
    });

    const finding = await orchestrator.researchAsset({
      assetId: "asset-candle-1",
      requestId: "video-1",
    });

    expect(finding.engine.modalityUsed).toBe("transcript_only");
    expect(finding.viewingDisclosure).toMatch(/did not watch/i);
    expect(finding.transcript.available).toBe(true);
    expect(finding.concepts.some(concept => concept.id === "candlestick")).toBe(true);
    expect(finding.frameObservations).toHaveLength(0);
    expect(finding.chartExplanations.every(item => item.sourceModality === "transcript_only")).toBe(true);
    expect(finding.claims.some(claim => claim.requiresExternalVerification)).toBe(true);
    expect(finding.safety.promptInjectionFlags.length).toBeGreaterThan(0);
    expect(finding.approval.status).toBe("pending");
    expect(budget.snapshot().byFeature.research.researchTokens).toBe(100);
  });

  it("records visual frames only when modality supports them", async () => {
    const registry = createVideoAssetRegistry([asset({ id: "asset-visual", contentDigest: "b".repeat(32) })]);
    const budget = createTokenBudgetManager({ researchEnabled: true, freeModelAllowanceWeight: 1 });
    const orchestrator = createVideoResearchOrchestrator({
      registry,
      provider: createMockVideoProvider("visual_frames"),
      budget,
      enabled: true,
      tokenEstimate: 80,
    });
    const finding = await orchestrator.researchAsset({
      assetId: "asset-visual",
      requestId: "video-visual",
      preferredModality: "visual_frames",
    });
    expect(finding.frameObservations.length).toBeGreaterThan(0);
    expect(finding.demonstrations.length).toBeGreaterThan(0);
    expect(finding.chartExplanations.some(item => item.sourceModality === "visual_frames")).toBe(true);
    expect(finding.viewingDisclosure).not.toMatch(/did not watch/i);
  });

  it("deduplicates by content digest and records cache avoidance", async () => {
    const registry = createVideoAssetRegistry([asset()]);
    const budget = createTokenBudgetManager({ researchEnabled: true, freeModelAllowanceWeight: 1 });
    const provider = createMockVideoProvider("transcript_only");
    const cache = createVideoResearchCache();
    const orchestrator = createVideoResearchOrchestrator({
      registry,
      provider,
      budget,
      cache,
      enabled: true,
      tokenEstimate: 50,
    });
    const first = await orchestrator.researchAsset({ assetId: "asset-candle-1", requestId: "v-a" });
    const second = await orchestrator.researchAsset({ assetId: "asset-candle-1", requestId: "v-b" });
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(provider.callCount()).toBe(1);
    expect(budget.snapshot().cache.hits).toBe(1);
  });

  it("cross-checks verification claims via web research when configured", async () => {
    const registry = createVideoAssetRegistry([asset({ id: "asset-web", contentDigest: "c".repeat(32) })]);
    const budget = createTokenBudgetManager({ researchEnabled: true, freeModelAllowanceWeight: 1, rateLimitPerMinute: 40 });
    const web = createResearchOrchestrator({
      provider: createMockResearchProvider([{
        url: "https://www.federalreserve.gov/monetarypolicy.htm",
        title: "Federal Reserve",
        excerpt: "The Federal Reserve publishes the current target range for the federal funds rate after each FOMC meeting for public reference.",
        publishedAt: "2025-01-15T00:00:00.000Z",
      }]),
      budget,
      enabled: true,
      tokenEstimate: 40,
    });
    const orchestrator = createVideoResearchOrchestrator({
      registry,
      provider: createMockVideoProvider("transcript_only"),
      budget,
      webResearch: web,
      enabled: true,
      tokenEstimate: 40,
    });
    const finding = await orchestrator.researchAsset({
      assetId: "asset-web",
      requestId: "video-web",
    });
    const verified = finding.claims.filter(claim => claim.requiresExternalVerification);
    expect(verified.length).toBeGreaterThan(0);
    expect(verified.some(claim => claim.webVerificationStatus !== "not_requested")).toBe(true);
  });

  it("requires approval before permanent corpus storage", async () => {
    const registry = createVideoAssetRegistry([asset({ id: "asset-approve", contentDigest: "d".repeat(32) })]);
    const budget = createTokenBudgetManager({ researchEnabled: true, freeModelAllowanceWeight: 1 });
    const orchestrator = createVideoResearchOrchestrator({
      registry,
      provider: createMockVideoProvider("transcript_only"),
      budget,
      enabled: true,
      tokenEstimate: 30,
    });
    const finding = await orchestrator.researchAsset({
      assetId: "asset-approve",
      requestId: "video-approve",
    });
    const corpus = createKnowledgeCorpus();
    expect(() => ingestApprovedVideoFinding(finding, corpus, "founder")).toThrow(/approved/i);

    const approved = approveVideoFinding(finding, "founder");
    const { documents } = ingestApprovedVideoFinding(approved, corpus, "founder");
    expect(documents[0]?.approval.status).toBe("pending");
    expect((await corpus.retrieve("candlestick")).length).toBe(0);
  });

  it("stays fail-closed when video research is disabled and refuses unknown assets", async () => {
    const registry = createVideoAssetRegistry([asset({ id: "asset-off", contentDigest: "e".repeat(32) })]);
    const budget = createTokenBudgetManager({ researchEnabled: true, freeModelAllowanceWeight: 1 });
    const orchestrator = createVideoResearchOrchestrator({
      registry,
      provider: createMockVideoProvider("transcript_only"),
      budget,
      enabled: false,
      tokenEstimate: 20,
    });
    const finding = await orchestrator.researchAsset({
      assetId: "asset-off",
      requestId: "video-off",
    });
    expect(finding.engine.modalityUsed).toBe("metadata_only");
    expect(finding.limitations.join(" ")).toMatch(/claude-video is not installed/i);
    await expect(orchestrator.researchAsset({
      assetId: "missing",
      requestId: "video-missing",
    })).rejects.toThrow(/unauthorized|unknown/i);
  });
});

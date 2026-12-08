import "server-only";
import { getServerTokenBudgetManager } from "../budget/runtime.server";
import { createVideoResearchCache } from "./cache";
import { createVideoResearchOrchestrator, type VideoResearchOrchestrator } from "./orchestrator";
import type { VideoResearchProvider } from "./provider";
import { createVideoAssetRegistry, type VideoAssetRegistry } from "./registry";

/**
 * Server video research wiring. No bradautomates/claude-video install.
 * Provider must be injected after founder approval of a separate worker/adapter.
 */
export function videoResearchEnabledFromEnv(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.MENTOR_VIDEO_RESEARCH_ENABLED === "true";
}

let registry: VideoAssetRegistry | null = null;
let orchestrator: VideoResearchOrchestrator | null = null;

export function getVideoAssetRegistry(): VideoAssetRegistry {
  if (!registry) registry = createVideoAssetRegistry();
  return registry;
}

export function getServerVideoResearchOrchestrator(
  provider: VideoResearchProvider | null,
  env: Record<string, string | undefined> = process.env,
): VideoResearchOrchestrator | null {
  if (!provider) return null;
  if (!orchestrator) {
    orchestrator = createVideoResearchOrchestrator({
      registry: getVideoAssetRegistry(),
      provider,
      budget: getServerTokenBudgetManager(),
      cache: createVideoResearchCache(),
      enabled: videoResearchEnabledFromEnv(env),
    });
  }
  return orchestrator;
}

export function resetVideoRuntimeForTests() {
  registry = null;
  orchestrator = null;
}

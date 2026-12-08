import "server-only";
import { getServerTokenBudgetManager } from "../budget/runtime.server";
import { createResearchOrchestrator, type ResearchOrchestrator } from "./orchestrator";
import { createProposalStore, type ProposalStore } from "./proposals";
import type { ResearchSearchProvider } from "./provider";

/**
 * Server research wiring. Search API keys must live in server env / secrets only.
 * This module never returns credentials and does not read NEXT_PUBLIC_* secrets.
 */
export function researchEnabledFromEnv(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.MENTOR_RESEARCH_ENABLED === "true";
}

let proposals: ProposalStore | null = null;
let orchestrator: ResearchOrchestrator | null = null;

export function getResearchProposalStore(): ProposalStore {
  if (!proposals) proposals = createProposalStore();
  return proposals;
}

export function getServerResearchOrchestrator(
  provider: ResearchSearchProvider | null,
  env: Record<string, string | undefined> = process.env,
): ResearchOrchestrator | null {
  if (!provider) return null;
  if (!orchestrator) {
    orchestrator = createResearchOrchestrator({
      provider,
      budget: getServerTokenBudgetManager(),
      proposals: getResearchProposalStore(),
      enabled: researchEnabledFromEnv(env),
    });
  }
  return orchestrator;
}

export function resetResearchRuntimeForTests() {
  proposals = null;
  orchestrator = null;
}

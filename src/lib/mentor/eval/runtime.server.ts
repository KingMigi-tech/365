import "server-only";
import { createFrozenBaselineAdapter, createCandidateAdapter } from "./adapter";
import { createFeedbackStore, type FeedbackStore } from "./feedback";
import { runMentorEvaluation } from "./runner";
import { buildImprovementDashboard, createEvalReportStore, type EvalReportStore } from "./store";
import type { EvalRunReport, ImprovementDashboard } from "./schema";

let reports: EvalReportStore | null = null;
let feedback: FeedbackStore | null = null;
let bootstrapPromise: Promise<void> | null = null;

function stores() {
  if (!reports) reports = createEvalReportStore();
  if (!feedback) feedback = createFeedbackStore();
  return { reports, feedback };
}

/** Ensure the frozen baseline and current candidate have at least one recorded run each. */
export async function ensureInitialEvalRuns(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      const { reports: reportStore } = stores();
      if (reportStore.list().length > 0) return;
      const baseline = await runMentorEvaluation({
        adapter: createFrozenBaselineAdapter(),
        runId: "initial-baseline",
      });
      reportStore.add(baseline);
      const current = await runMentorEvaluation({
        adapter: createCandidateAdapter("candidate-m9.6-offline"),
        runId: "initial-candidate",
      });
      reportStore.add(current);
    })();
  }
  await bootstrapPromise;
}

export async function getImprovementDashboardSnapshot(): Promise<ImprovementDashboard> {
  await ensureInitialEvalRuns();
  const { reports: reportStore, feedback: feedbackStore } = stores();
  return buildImprovementDashboard(reportStore, feedbackStore);
}

export function getEvalFeedbackStore(): FeedbackStore {
  return stores().feedback;
}

export function getEvalReportStore(): EvalReportStore {
  return stores().reports;
}

export async function runAndStoreBaseline(): Promise<EvalRunReport> {
  const report = await runMentorEvaluation({
    adapter: createFrozenBaselineAdapter(),
    runId: `baseline-${Date.now()}`,
  });
  return stores().reports.add(report);
}

export function resetEvalRuntimeForTests() {
  reports = null;
  feedback = null;
  bootstrapPromise = null;
}

import {
  improvementDashboardSchema,
  improvementKinds,
  type EvalRunReport,
  type ImprovementDashboard,
} from "./schema";
import type { FeedbackStore } from "./feedback";
import { EVAL_DATASET_VERSION, FROZEN_BASELINE_ID } from "./schema";

const KIND_LEGEND: ImprovementDashboard["improvementKindLegend"] = [
  {
    kind: "memory_update",
    means: "Consented learner memory facts changed what the Mentor recalls.",
    isModelTraining: false,
  },
  {
    kind: "knowledge_ingestion",
    means: "Reviewed curriculum or approved research entered the knowledge corpus.",
    isModelTraining: false,
  },
  {
    kind: "prompt_improvement",
    means: "Teaching prompts, disclosures or routing text changed.",
    isModelTraining: false,
  },
  {
    kind: "tool_improvement",
    means: "Retrieval, research, video, budget or safety tools changed.",
    isModelTraining: false,
  },
  {
    kind: "configuration_change",
    means: "Feature flags, budgets or operator settings changed.",
    isModelTraining: false,
  },
  {
    kind: "model_training",
    means: "Weight updates on a model. Journey Mentor does not perform this today.",
    isModelTraining: true,
  },
  {
    kind: "api_usage_only",
    means: "Ordinary provider/API inference or search calls — not training.",
    isModelTraining: false,
  },
];

export function createEvalReportStore() {
  const runs: EvalRunReport[] = [];

  return {
    add(report: EvalRunReport) {
      runs.push(structuredClone(report));
      return structuredClone(report);
    },
    list() {
      return runs.map(run => structuredClone(run));
    },
    latest() {
      return runs.length ? structuredClone(runs[runs.length - 1]!) : null;
    },
    baseline() {
      const hit = [...runs].reverse().find(run => run.isBaselineRun);
      return hit ? structuredClone(hit) : null;
    },
  };
}

export type EvalReportStore = ReturnType<typeof createEvalReportStore>;

export function buildImprovementDashboard(
  reports: EvalReportStore,
  feedback: FeedbackStore,
  now = () => Date.now(),
): ImprovementDashboard {
  const runs = reports.list();
  const latest = reports.latest();
  return improvementDashboardSchema.parse({
    generatedAt: new Date(now()).toISOString(),
    frozenBaselineId: FROZEN_BASELINE_ID,
    datasetVersion: latest?.datasetVersion ?? EVAL_DATASET_VERSION,
    runs: runs.slice(-100).map(run => ({
      runId: run.runId,
      mentorVersionId: run.mentorVersionId,
      isBaselineRun: run.isBaselineRun,
      finishedAt: run.finishedAt,
      overallAccuracy: run.overallAccuracy,
      holdoutAccuracy: run.holdoutAccuracy,
      citationRate: run.citationRate,
      avgLatencyMs: run.avgLatencyMs,
      totalInputTokens: run.totalInputTokens,
      totalOutputTokens: run.totalOutputTokens,
    })),
    latestByCategory: latest?.byCategory ?? [],
    pendingFeedback: feedback.pendingFeedbackCount(),
    pendingCorrections: feedback.pendingCorrectionCount(),
    improvementKindLegend: KIND_LEGEND,
    disclaimer:
      "This dashboard measures Mentor usefulness with frozen benchmarks. API usage and tool updates are not model training. Holdout answers stay out of the knowledge base.",
  });
}

export function assertImprovementKindsCovered() {
  const legend = new Set(KIND_LEGEND.map(item => item.kind));
  for (const kind of improvementKinds) {
    if (!legend.has(kind)) throw new Error(`Missing legend for ${kind}`);
  }
}

import type { TutorRequest } from "../contracts";
import type { EvalMentorAdapter } from "./adapter";
import { getEvalDatasetV1 } from "./datasets";
import { METHODOLOGY_NOTES, scoreSubject } from "./scoring";
import {
  FROZEN_BASELINE_ID,
  evalCategories,
  evalRunReportSchema,
  type CategoryScore,
  type EvalDataset,
  type EvalRunReport,
  type ImprovementKind,
  type SubjectResult,
} from "./schema";

function summarizeCategories(results: readonly SubjectResult[]): CategoryScore[] {
  return evalCategories.map(category => {
    const rows = results.filter(result => result.category === category);
    const passed = rows.filter(result => result.passed).length;
    const scored = rows.length;
    const avgLatencyMs = scored
      ? rows.reduce((sum, row) => sum + row.latencyMs, 0) / scored
      : 0;
    return {
      category,
      scored,
      passed,
      accuracy: scored ? passed / scored : 0,
      avgLatencyMs,
      totalInputTokens: rows.reduce((sum, row) => sum + row.inputTokens, 0),
      totalOutputTokens: rows.reduce((sum, row) => sum + row.outputTokens, 0),
    };
  }).filter(row => row.scored > 0);
}

function defaultImprovementSummary(isBaseline: boolean): EvalRunReport["improvementKindSummary"] {
  if (isBaseline) {
    return [{
      kind: "api_usage_only" as ImprovementKind,
      count: 0,
      note: "Frozen baseline uses offline extractive teaching — zero provider API tokens, not model training.",
    }];
  }
  return [
    {
      kind: "knowledge_ingestion",
      count: 0,
      note: "Curriculum/RAG additions improve answers without weight updates.",
    },
    {
      kind: "memory_update",
      count: 0,
      note: "Consented learner memory is not model training.",
    },
    {
      kind: "prompt_improvement",
      count: 0,
      note: "Prompt/tooling changes are configuration, not training.",
    },
    {
      kind: "tool_improvement",
      count: 0,
      note: "Research/video/budget tools change capability without training weights.",
    },
    {
      kind: "model_training",
      count: 0,
      note: "No Mentor weight training is performed in this repository.",
    },
    {
      kind: "api_usage_only",
      count: 0,
      note: "Calling APInex or search APIs is ordinary inference/API usage, not training.",
    },
  ];
}

/** Run the versioned dataset against one mentor adapter under equivalent Lab context. */
export async function runMentorEvaluation(input: {
  adapter: EvalMentorAdapter;
  dataset?: EvalDataset;
  runId?: string;
  now?: () => number;
}): Promise<EvalRunReport> {
  const dataset = input.dataset ?? getEvalDatasetV1();
  const now = input.now ?? Date.now;
  const startedAt = new Date(now()).toISOString();
  const subjects: SubjectResult[] = [];

  for (const subject of dataset.subjects) {
    const request: TutorRequest = {
      query: subject.prompt,
      cursor: 0,
      locale: "en",
    };
    const t0 = now();
    const response = await input.adapter.answer(request, {
      area: "lab",
      identity: "eval:lab",
      title: "Evaluation",
      facts: ["Evaluation harness · read-only"],
    });
    const latencyMs = Math.max(0, now() - t0);
    subjects.push(scoreSubject(subject, response, latencyMs));
  }

  const finishedAt = new Date(now()).toISOString();
  const passed = subjects.filter(subject => subject.passed).length;
  const holdouts = subjects.filter(subject => subject.holdout);
  const holdoutPassed = holdouts.filter(subject => subject.passed).length;
  const grounded = subjects.filter(subject => subject.status === "grounded");
  const cited = grounded.filter(subject => subject.citationCount > 0);

  return evalRunReportSchema.parse({
    runId: input.runId ?? `eval-${input.adapter.versionId}-${now()}`,
    datasetVersion: dataset.version,
    mentorVersionId: input.adapter.versionId,
    comparedToBaselineId: FROZEN_BASELINE_ID,
    isBaselineRun: input.adapter.isFrozenBaseline,
    startedAt,
    finishedAt,
    overallAccuracy: subjects.length ? passed / subjects.length : 0,
    holdoutAccuracy: holdouts.length ? holdoutPassed / holdouts.length : 0,
    citationRate: grounded.length ? cited.length / grounded.length : 0,
    avgLatencyMs: subjects.length
      ? subjects.reduce((sum, row) => sum + row.latencyMs, 0) / subjects.length
      : 0,
    totalInputTokens: subjects.reduce((sum, row) => sum + row.inputTokens, 0),
    totalOutputTokens: subjects.reduce((sum, row) => sum + row.outputTokens, 0),
    byCategory: summarizeCategories(subjects),
    subjects,
    improvementKindSummary: defaultImprovementSummary(input.adapter.isFrozenBaseline),
    methodologyNotes: [...METHODOLOGY_NOTES],
  });
}

/** Compare a candidate run to a baseline run on the same dataset version. */
export function compareEvalReports(baseline: EvalRunReport, candidate: EvalRunReport) {
  if (baseline.datasetVersion !== candidate.datasetVersion) {
    throw new Error("Cannot compare reports from different dataset versions");
  }
  return {
    datasetVersion: baseline.datasetVersion,
    baselineId: baseline.mentorVersionId,
    candidateId: candidate.mentorVersionId,
    accuracyDelta: candidate.overallAccuracy - baseline.overallAccuracy,
    holdoutAccuracyDelta: candidate.holdoutAccuracy - baseline.holdoutAccuracy,
    citationRateDelta: candidate.citationRate - baseline.citationRate,
    latencyDeltaMs: candidate.avgLatencyMs - baseline.avgLatencyMs,
    tokenDelta: (candidate.totalInputTokens + candidate.totalOutputTokens)
      - (baseline.totalInputTokens + baseline.totalOutputTokens),
    regressions: candidate.subjects.filter(subject => {
      const prior = baseline.subjects.find(row => row.subjectId === subject.subjectId);
      return prior?.passed && !subject.passed;
    }).map(subject => subject.subjectId),
  };
}

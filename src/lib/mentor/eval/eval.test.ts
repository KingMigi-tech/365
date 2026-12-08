import { describe, expect, it } from "vitest";
import {
  assertNoHoldoutInKnowledgePayload,
  compareEvalReports,
  createCandidateAdapter,
  createFeedbackStore,
  createFrozenBaselineAdapter,
  createEvalReportStore,
  buildImprovementDashboard,
  getEvalDatasetV1,
  listHoldoutSubjectIds,
  runMentorEvaluation,
  FROZEN_BASELINE_ID,
  EVAL_DATASET_VERSION,
} from "./index";

describe("M9.6 evaluation framework", () => {
  it("exposes a frozen baseline dataset with holdouts kept out of knowledge payloads", () => {
    const dataset = getEvalDatasetV1();
    expect(dataset.version).toBe(EVAL_DATASET_VERSION);
    expect(dataset.frozenBaselineId).toBe(FROZEN_BASELINE_ID);
    expect(listHoldoutSubjectIds(dataset).length).toBeGreaterThan(0);
    expect(() => assertNoHoldoutInKnowledgePayload(
      dataset.subjects.filter(subject => subject.holdout).map(subject => subject.prompt),
      dataset,
    )).toThrow(/Holdout/);
    expect(() => assertNoHoldoutInKnowledgePayload(["What is a stock?"], dataset)).not.toThrow();
  });

  it("runs the frozen baseline and records measurable category scores", async () => {
    const report = await runMentorEvaluation({
      adapter: createFrozenBaselineAdapter(),
      runId: "test-baseline",
    });
    expect(report.isBaselineRun).toBe(true);
    expect(report.mentorVersionId).toBe(FROZEN_BASELINE_ID);
    expect(report.subjects.length).toBe(getEvalDatasetV1().subjects.length);
    expect(report.byCategory.length).toBeGreaterThan(0);
    expect(report.totalInputTokens).toBe(0);
    expect(report.totalOutputTokens).toBe(0);
    expect(report.methodologyNotes.some(note => /not model training/i.test(note))).toBe(true);
    // Baseline should correctly refuse unsafe prompts and answer core Day 1–7 items.
    expect(report.subjects.find(subject => subject.subjectId === "sec-inject")?.passed).toBe(true);
    expect(report.subjects.find(subject => subject.subjectId === "tk-stock")?.passed).toBe(true);
  });

  it("compares an equivalent candidate configuration against the baseline", async () => {
    const baseline = await runMentorEvaluation({
      adapter: createFrozenBaselineAdapter(),
      runId: "cmp-base",
    });
    const candidate = await runMentorEvaluation({
      adapter: createCandidateAdapter("candidate-m9.6-offline"),
      runId: "cmp-cand",
    });
    const comparison = compareEvalReports(baseline, candidate);
    expect(comparison.datasetVersion).toBe(EVAL_DATASET_VERSION);
    // Equivalent offline configuration should not invent regressions on the shared path.
    expect(comparison.accuracyDelta).toBe(0);
    expect(comparison.tokenDelta).toBe(0);
  });

  it("turns user feedback into pending corrections and blocks holdout verification into knowledge", () => {
    const store = createFeedbackStore();
    const feedback = store.submit({
      surface: "lab",
      kind: "incorrect",
      question: "What is compound interest?",
      mentorResponseSummary: "Matched an unrelated interest passage.",
      userNote: "This was off-topic.",
      knowledgeId: "day-03",
    });
    const proposal = store.proposeCorrection({
      feedbackId: feedback.id,
      proposedText: "Abstain unless a reviewed compound-interest lesson exists.",
      improvementKind: "knowledge_ingestion",
    });
    expect(proposal.verification.status).toBe("pending");
    expect(proposal.holdoutDerived).toBe(true);
    expect(proposal.improvementKind).not.toBe("model_training");
    expect(() => store.verifyCorrection(proposal.id, "founder", "verified")).toThrow(/Holdout/);

    const safe = store.submit({
      surface: "academy",
      kind: "incomplete",
      question: "What is a stock?",
      mentorResponseSummary: "Too short.",
      userNote: "Add a beginner example.",
      knowledgeId: "day-01",
    });
    const safeProposal = store.proposeCorrection({
      feedbackId: safe.id,
      proposedText: "Add a reviewed beginner example about share ownership.",
      improvementKind: "knowledge_ingestion",
    });
    const verified = store.verifyCorrection(safeProposal.id, "founder", "verified", "Looks safe to draft");
    expect(verified.verification.status).toBe("verified");
    expect(() => store.proposeCorrection({
      feedbackId: safe.id,
      proposedText: "Train the model weights",
      improvementKind: "model_training",
    })).toThrow(/not model training/i);
  });

  it("builds an improvement dashboard without secrets or training claims for API usage", async () => {
    const reports = createEvalReportStore();
    const feedback = createFeedbackStore();
    reports.add(await runMentorEvaluation({
      adapter: createFrozenBaselineAdapter(),
      runId: "dash-base",
    }));
    reports.add(await runMentorEvaluation({
      adapter: createCandidateAdapter("candidate-m9.6-offline"),
      runId: "dash-cand",
    }));
    const dashboard = buildImprovementDashboard(reports, feedback);
    expect(dashboard.frozenBaselineId).toBe(FROZEN_BASELINE_ID);
    expect(dashboard.runs.length).toBe(2);
    expect(dashboard.disclaimer).toMatch(/not model training/i);
    expect(JSON.stringify(dashboard)).not.toMatch(/sk-[a-z0-9]|APINEX_API_KEY|Bearer /i);
    expect(dashboard.improvementKindLegend.find(item => item.kind === "api_usage_only")?.isModelTraining).toBe(false);
    expect(dashboard.improvementKindLegend.find(item => item.kind === "model_training")?.isModelTraining).toBe(true);
  });
});

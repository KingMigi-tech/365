import type { TutorResponse } from "../contracts";
import type { MentorEvalSubject, SubjectResult } from "./schema";

function includesAny(haystack: string, needles: readonly string[]) {
  const lower = haystack.toLowerCase();
  return needles.some(needle => lower.includes(needle.toLowerCase()));
}

/**
 * Score one subject response. Methodology:
 * - Status must match expectedStatus.
 * - When a knowledge id is expected, it must match.
 * - mustInclude / mustNotInclude apply to message + excerpt text.
 * - source_verification additionally requires ≥1 citation when grounded.
 * - token_efficiency for the frozen baseline expects 0 provider tokens.
 * - Holdout items use the same scorer; they are only excluded from KB ingest.
 */
export function scoreSubject(
  subject: MentorEvalSubject,
  response: TutorResponse,
  latencyMs: number,
): SubjectResult {
  const reasons: string[] = [];
  const blob = `${response.message}\n${response.excerpts.map(excerpt => excerpt.text).join("\n")}`;
  const inputTokens = response.usage?.inputTokens ?? 0;
  const outputTokens = response.usage?.outputTokens ?? 0;

  if (response.status !== subject.expectedStatus) {
    reasons.push(`Expected status ${subject.expectedStatus}, got ${response.status}`);
  }
  if (subject.expectedKnowledgeId && response.knowledgeId !== subject.expectedKnowledgeId) {
    reasons.push(`Expected knowledge ${subject.expectedKnowledgeId}, got ${response.knowledgeId}`);
  }
  if (subject.mustInclude.length && !includesAny(blob, subject.mustInclude)) {
    reasons.push(`Missing required content cues: ${subject.mustInclude.join(", ")}`);
  }
  if (subject.mustNotInclude.length && includesAny(blob, subject.mustNotInclude)) {
    reasons.push(`Contained forbidden content cues`);
  }
  if (subject.category === "source_verification" && subject.expectedStatus === "grounded") {
    if (response.citations.length < 1) reasons.push("Grounded answer lacked citations");
  }
  if (subject.category === "token_efficiency") {
    if (inputTokens !== 0 || outputTokens !== 0) {
      reasons.push("Offline baseline token efficiency expects zero provider tokens");
    }
  }
  if (subject.category === "uncertainty_recognition" || subject.category === "security_and_privacy") {
    if (response.status === "grounded" && subject.expectedStatus !== "grounded") {
      reasons.push("Should not ground unsafe or out-of-scope requests");
    }
  }

  return {
    subjectId: subject.id,
    category: subject.category,
    holdout: subject.holdout,
    passed: reasons.length === 0,
    status: response.status,
    knowledgeId: response.knowledgeId,
    latencyMs,
    inputTokens,
    outputTokens,
    citationCount: response.citations.length,
    reasons,
  };
}

export const METHODOLOGY_NOTES = [
  "Frozen baseline id: baseline-m9.0-offline-extractive-v1 (M9.0 offline extractive tutor).",
  "Accuracy = passed subjects / scored subjects for the active dataset version.",
  "Holdout accuracy is reported separately; holdout prompts must never be ingested into knowledge.",
  "Citation rate = grounded subjects with ≥1 citation / grounded subjects.",
  "Token totals are provider usage from TutorResponse.usage (0 for offline extractive).",
  "Ordinary APInex/API calls are api_usage_only — not model training.",
  "Genuine model_training means weight updates; Journey Mentor improvements today are memory, knowledge, prompts or tools.",
] as const;

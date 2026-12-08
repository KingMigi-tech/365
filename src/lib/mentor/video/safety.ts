import { containsPromptInjection, sanitizeUntrustedText } from "../research/safety";

const FINANCIAL_ADVICE = [
  /guarantee[sd]?\s+(profit|returns?)/i,
  /\b(buy|sell|long|short)\s+[A-Z]{1,5}\b/,
  /sure\s+thing\s+trade/i,
  /risk[- ]free\s+return/i,
];

export function scanVideoText(text: string): {
  cleaned: string;
  promptInjectionFlags: string[];
  financialAdviceFlags: string[];
} {
  const promptInjectionFlags: string[] = [];
  const financialAdviceFlags: string[] = [];
  if (containsPromptInjection(text)) {
    promptInjectionFlags.push("Instruction-like language in video-derived text");
  }
  for (const pattern of FINANCIAL_ADVICE) {
    if (pattern.test(text)) financialAdviceFlags.push(pattern.source.slice(0, 80));
  }
  return {
    cleaned: sanitizeUntrustedText(text, 2000),
    promptInjectionFlags,
    financialAdviceFlags: [...new Set(financialAdviceFlags)].slice(0, 20),
  };
}

/** Learner-pasted open YouTube URLs are rejected; only registry asset IDs are processed. */
export function assertNotOpenLearnerYoutubeUrl(input: string): { ok: true } | { ok: false; reason: string } {
  if (/youtu\.be\/|youtube\.com\/(watch|shorts|embed)/i.test(input) && !input.startsWith("asset:")) {
    return {
      ok: false,
      reason: "Arbitrary YouTube URLs are not accepted. Register an authorized asset with permission evidence first.",
    };
  }
  return { ok: true };
}

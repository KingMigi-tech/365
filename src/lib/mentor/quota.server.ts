import "server-only";
import type { MentorQuota } from "./browser.server";

export type QuotaReservation = {
  subject: string;
  requestId: string;
  maxInputTokens: number;
  maxOutputTokens: number;
  /** Worst-case integer micro-USD for this reservation; retained on ambiguous failure. */
  estimatedMicroUsd: number;
};

export type QuotaLimits = {
  perSubjectDaily: number;
  perSubjectMinute: number;
  globalDailyMicroUsd: number;
  perRequestMicroUsd: number;
};

/** Durable atomic quota. Fail closed when the backing store is unavailable. */
export interface DurableMentorQuota extends MentorQuota {
  reserve(input: QuotaReservation): Promise<boolean>;
}

type Bucket = { minuteWindow: number; minuteCount: number; day: string; dayCount: number; dayMicroUsd: number };

function dayKey(now: number) {
  return new Date(now).toISOString().slice(0, 10);
}

function minuteWindow(now: number) {
  return Math.floor(now / 60_000);
}

/**
 * Process-local meter for tests and the local next-dev pilot only.
 * Not safe across Cloudflare Worker isolates — production must bind a Durable Object.
 */
export function createMemoryQuota(
  limits: QuotaLimits,
  now: () => number = Date.now,
): DurableMentorQuota {
  const subjects = new Map<string, Bucket>();
  let global: Bucket = { minuteWindow: 0, minuteCount: 0, day: "", dayCount: 0, dayMicroUsd: 0 };

  function touch(bucket: Bucket, at: number): Bucket {
    const day = dayKey(at);
    const minute = minuteWindow(at);
    if (bucket.day !== day) {
      bucket.day = day;
      bucket.dayCount = 0;
      bucket.dayMicroUsd = 0;
    }
    if (bucket.minuteWindow !== minute) {
      bucket.minuteWindow = minute;
      bucket.minuteCount = 0;
    }
    return bucket;
  }

  return {
    async reserve(input) {
      if (
        !Number.isInteger(input.estimatedMicroUsd) ||
        input.estimatedMicroUsd < 0 ||
        input.estimatedMicroUsd > limits.perRequestMicroUsd
      ) {
        return false;
      }
      const at = now();
      global = touch(global, at);
      if (global.dayMicroUsd + input.estimatedMicroUsd > limits.globalDailyMicroUsd) return false;

      let subject = subjects.get(input.subject);
      if (!subject) {
        subject = { minuteWindow: 0, minuteCount: 0, day: "", dayCount: 0, dayMicroUsd: 0 };
        subjects.set(input.subject, subject);
      }
      subject = touch(subject, at);
      if (subject.dayCount >= limits.perSubjectDaily) return false;
      if (subject.minuteCount >= limits.perSubjectMinute) return false;

      subject.dayCount += 1;
      subject.minuteCount += 1;
      subject.dayMicroUsd += input.estimatedMicroUsd;
      global.dayCount += 1;
      global.dayMicroUsd += input.estimatedMicroUsd;
      return true;
    },
  };
}

/** Production binding: a Durable Object or equivalent that implements `reserve` transactionally. */
export interface MentorQuotaDurableObject {
  reserve(input: QuotaReservation): Promise<boolean>;
}

export function createDurableObjectQuota(stub: MentorQuotaDurableObject | null): DurableMentorQuota | null {
  if (!stub) return null;
  return {
    async reserve(input) {
      return stub.reserve(input);
    },
  };
}

export function estimateReservationMicroUsd(inputTokens: number, outputTokens: number, prices: {
  inputPerMillionMicroUsd: number;
  outputPerMillionMicroUsd: number;
}) {
  const input = Math.ceil((inputTokens * prices.inputPerMillionMicroUsd) / 1_000_000);
  const output = Math.ceil((outputTokens * prices.outputPerMillionMicroUsd) / 1_000_000);
  return input + output;
}

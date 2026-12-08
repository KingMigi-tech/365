/**
 * Mentor integration safety contract.
 * The Mentor observes Academy / Lab / Life context and must never mutate simulation state.
 */
export const MENTOR_FORBIDDEN_MUTATIONS = [
  "cashMinor",
  "savingsMinor",
  "debtPrincipalMinor",
  "ledger",
  "placeOrder",
  "executeTrade",
  "advanceDay",
  "learningDay",
  "worldDay",
  "completeLesson",
  "awardXp",
] as const;

export type MentorForbiddenMutation = (typeof MENTOR_FORBIDDEN_MUTATIONS)[number];

/** Runtime guard for integration tests — Mentor service exports must not include mutators. */
export function assertMentorServiceIsReadOnly(serviceKeys: readonly string[]) {
  const forbidden = new Set(MENTOR_FORBIDDEN_MUTATIONS.map(key => key.toLowerCase()));
  for (const key of serviceKeys) {
    if (forbidden.has(key.toLowerCase())) {
      throw new Error(`Mentor service must not expose mutation surface: ${key}`);
    }
  }
}

export const MENTOR_READ_ONLY_DISCLOSURE =
  "Mentor context is read-only. It cannot change balances, execute trades, advance days, complete lessons or alter simulation state.";

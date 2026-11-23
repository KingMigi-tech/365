import { updateStore, readStore } from "@/lib/progress/local-store";
import type {
  LearningJournalEntry,
  ProductFeedbackEntry,
  ProductFindingStatus,
} from "@/lib/progress/types";

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

let findingSeq = 1;

export function listLearningJournal(): LearningJournalEntry[] {
  return readStore().learningJournal.slice().reverse();
}

export function listProductFeedback(): ProductFeedbackEntry[] {
  return readStore().productFeedback.slice().reverse();
}

export function addLearningJournalEntry(input: {
  day: number | null;
  understood: string;
  confused: string;
  helpedMost: string;
}) {
  const entry: LearningJournalEntry = {
    id: uid("lj"),
    day: input.day,
    createdAt: new Date().toISOString(),
    understood: input.understood.trim(),
    confused: input.confused.trim(),
    helpedMost: input.helpedMost.trim(),
  };
  updateStore((store) => ({
    ...store,
    learningJournal: [...store.learningJournal, entry],
    xp: store.xp + 4,
  }));
  return entry;
}

export function addProductFeedbackEntry(input: {
  day: number | null;
  observedFriction: string;
  proposedSolution: string;
  impact?: string;
  priority?: "low" | "medium" | "high";
  understood?: string;
  confused?: string;
  helpedMost?: string;
  productChange?: string;
}) {
  const store = readStore();
  findingSeq = Math.max(findingSeq, store.productFeedback.length + 1);
  const code = `D-${String(findingSeq).padStart(3, "0")}`;
  findingSeq += 1;
  const entry: ProductFeedbackEntry = {
    id: uid("pf"),
    findingCode: code,
    day: input.day,
    createdAt: new Date().toISOString(),
    source: "Tester guest session",
    observedFriction: input.observedFriction.trim(),
    impact: (input.impact ?? "Beginner friction").trim(),
    proposedSolution: input.proposedSolution.trim(),
    priority: input.priority ?? "medium",
    status: "Logged" satisfies ProductFindingStatus,
    understood: input.understood?.trim(),
    confused: input.confused?.trim(),
    helpedMost: input.helpedMost?.trim(),
    productChange: input.productChange?.trim() ?? input.proposedSolution.trim(),
  };
  updateStore((s) => ({
    ...s,
    productFeedback: [...s.productFeedback, entry],
    xp: s.xp + 4,
  }));
  return entry;
}

/**
 * Tester #001 seed findings belong in DISCOVERY_LOG.md / product docs —
 * not in every new learner account. Kept as a no-op for call-site compatibility.
 */
export function seedInitialFindingsIfEmpty() {
  return;
}

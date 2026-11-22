export type DayProgressStatus =
  | "locked"
  | "available"
  | "in_progress"
  | "completed"
  | "needs_review";

export type DayXpAwardKey = "teach" | "practice" | "quiz_pass" | "quiz_fail" | "reflect";

export type DayProgress = {
  day: number;
  status: DayProgressStatus;
  completedTeachSteps: string[];
  practiceCompleted: boolean;
  quizScore: number | null;
  quizPassed: boolean;
  reflectionText: string | null;
  reflectionSaved: boolean;
  completedAt: string | null;
  updatedAt: string;
  /** Idempotent XP markers — each key awarded at most once per day. */
  xpAwarded: Partial<Record<DayXpAwardKey, true>>;
};

export type GuestProfile = {
  id: string;
  displayName?: string;
  challengeStartDate: string;
  createdAt: string;
  timezone: string;
};

export type LearningJournalEntry = {
  id: string;
  day: number | null;
  createdAt: string;
  understood: string;
  confused: string;
  helpedMost: string;
};

export type ProductFindingStatus =
  | "Logged"
  | "Needs validation"
  | "Ready to test"
  | "Tested"
  | "Released";

export type ProductFeedbackEntry = {
  id: string;
  findingCode: string;
  day: number | null;
  createdAt: string;
  source: string;
  observedFriction: string;
  impact: string;
  proposedSolution: string;
  priority: "low" | "medium" | "high";
  status: ProductFindingStatus;
  understood?: string;
  confused?: string;
  helpedMost?: string;
  productChange?: string;
};

export type MiguelStoreV1 = {
  version: 1;
  profile: GuestProfile;
  dayProgress: Record<string, DayProgress>;
  learningJournal: LearningJournalEntry[];
  productFeedback: ProductFeedbackEntry[];
  streak: { current: number; longest: number; lastActiveDate: string | null };
  xp: number;
};

export const STORE_KEY = "miguel365.v1";
export const LEGACY_V3_KEY = "miguel365_beginner_v3";

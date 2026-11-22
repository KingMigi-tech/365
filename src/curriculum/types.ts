export type DayStatus = "available" | "coming_soon";
export type PracticeMode =
  | "concept_only"
  | "chart_reading"
  | "order_mechanics"
  | "risk_math"
  | "simulated_trade";

export type TeachStep = {
  id: string;
  title: string;
  body: string[];
  callout?: string;
};

export type PracticeItem =
  | {
      id: string;
      kind: "compare";
      prompt: string;
      leftLabel: string;
      rightLabel: string;
      options: { id: string; text: string; correctSide: "left" | "right" }[];
    }
  | {
      id: string;
      kind: "sort";
      prompt: string;
      categories: { id: string; label: string }[];
      items: { id: string; text: string; correctCategoryId: string }[];
    }
  | {
      id: string;
      kind: "multiple_choice_practice";
      prompt: string;
      choices: { id: string; text: string; correct: boolean }[];
      explanation: string;
    }
  | {
      id: string;
      kind: "label";
      prompt: string;
      diagram: string;
      labels: { id: string; text: string; correct: boolean }[];
    }
  | {
      id: string;
      kind: "identify";
      prompt: string;
      scenarios: {
        id: string;
        description: string;
        choices: { id: string; text: string; correct: boolean }[];
      }[];
    }
  | {
      id: string;
      kind: "price_match";
      prompt: string;
      scenarios: {
        id: string;
        buyerBid: number;
        sellerAsk: number;
        question: string;
        choices: { id: string; text: string; correct: boolean }[];
        explanation: string;
      }[];
    }
  | {
      id: string;
      kind: "chart_identify";
      prompt: string;
      points: { label: string; price: number }[];
      questions: {
        id: string;
        prompt: string;
        /** Correct point label the learner must select on the chart */
        correctLabel: string;
        hint: string;
        explanation: string;
      }[];
    };

export type QuizQuestion = {
  id: string;
  prompt: string;
  choices: { id: string; text: string; correct: boolean }[];
  explanation: string;
};

export type DayLesson = {
  id: string;
  day: number;
  dayNumber: number;
  slug: string;
  moduleId: string;
  title: string;
  subtitle: string;
  level: "foundation" | "charts" | "orders" | "risk" | "practice";
  status: DayStatus;
  estimatedMinutes: number;
  readingTimeMinutes: number;
  learningObjectives: string[];
  /** @deprecated prefer learningObjectives */
  learningGoals: string[];
  prerequisiteDayIds: number[];
  teach: TeachStep[];
  guidedPractice: PracticeItem[];
  quiz: QuizQuestion[];
  quizPassScore: number;
  reflectionPrompts: string[];
  evidencePrompt: string;
  practiceMode: PracticeMode;
  completionCriteria: string[];
  version: string;
  publicationStatus: "published" | "draft";
  requiresJournalOnComplete?: boolean;
  unlocksLab?: "line_chart" | "ohlc" | null;
};

export type DayPlaceholder = {
  day: number;
  title: string;
  status: "coming_soon";
  monthHint: string;
  publicationStatus: "draft";
};

export type CurriculumEntry = DayLesson | DayPlaceholder;

export function isFullLesson(entry: CurriculumEntry): entry is DayLesson {
  return entry.status === "available" && "teach" in entry;
}

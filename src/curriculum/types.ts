export type DayStatus = "available" | "coming_soon";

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
    };

export type QuizQuestion = {
  id: string;
  prompt: string;
  choices: { id: string; text: string; correct: boolean }[];
  explanation: string;
};

export type DayLesson = {
  day: number;
  title: string;
  subtitle: string;
  status: DayStatus;
  estimatedMinutes: number;
  learningGoals: string[];
  teach: TeachStep[];
  guidedPractice: PracticeItem[];
  quiz: QuizQuestion[];
  quizPassScore: number;
  evidencePrompt: string;
  requiresJournalOnComplete?: boolean;
};

export type DayPlaceholder = {
  day: number;
  title: string;
  status: "coming_soon";
  monthHint: string;
};

export type CurriculumEntry = DayLesson | DayPlaceholder;

export function isFullLesson(entry: CurriculumEntry): entry is DayLesson {
  return entry.status === "available" && "teach" in entry;
}

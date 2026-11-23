import { defineLesson } from "../meta";

export const day05 = defineLesson({
  day: 5,
  title: "Rising, falling, and sideways movement",
  subtitle: "Three simple ways to describe direction",
  status: "available",
  estimatedMinutes: 45,
  learningGoals: [
    "Name rising, falling, and sideways movement",
    "Identify direction on simple fictional charts",
    "Avoid overclaiming — direction is a description, not a prophecy",
  ],
  teach: [
    {
      id: "d5-t1",
      title: "Three plain descriptions",
      body: [
        "Rising (uptrend-ish): prices make higher points over the window you are viewing.",
        "Falling (downtrend-ish): prices make lower points over that window.",
        "Sideways: prices bounce in a range without a clear higher or lower path.",
      ],
      callout: "These are descriptions of what already happened on the chart — not guarantees of what happens next.",
    },
    {
      id: "d5-t2",
      title: "Why the window matters",
      body: [
        "The same asset can look rising on a 5-day view and sideways on a 5-month view.",
        "Always notice the time span you are reading before labelling direction.",
      ],
    },
    {
      id: "d5-t3",
      title: "Keep language honest",
      body: [
        "Say: “In this example window, price rose.” Do not say: “It must keep rising.”",
        "The Journey trains observation first. Prediction systems come much later — if at all — and never as promises.",
      ],
    },
  ],
  guidedPractice: [
    {
      id: "d5-p1",
      kind: "identify",
      prompt: "Label the direction for each fictional sequence.",
      scenarios: [
        {
          id: "a",
          description: "10 → 12 → 14 → 15",
          choices: [
            { id: "1", text: "Rising", correct: true },
            { id: "2", text: "Falling", correct: false },
            { id: "3", text: "Sideways", correct: false },
          ],
        },
        {
          id: "b",
          description: "30 → 28 → 25 → 24",
          choices: [
            { id: "1", text: "Rising", correct: false },
            { id: "2", text: "Falling", correct: true },
            { id: "3", text: "Sideways", correct: false },
          ],
        },
        {
          id: "c",
          description: "50 → 51 → 49 → 50 → 51 → 49",
          choices: [
            { id: "1", text: "Rising", correct: false },
            { id: "2", text: "Falling", correct: false },
            { id: "3", text: "Sideways", correct: true },
          ],
        },
        {
          id: "d",
          description: "5 → 6 → 8 → 11",
          choices: [
            { id: "1", text: "Rising", correct: true },
            { id: "2", text: "Sideways", correct: false },
          ],
        },
        {
          id: "e",
          description: "100 → 97 → 95 → 90",
          choices: [
            { id: "1", text: "Falling", correct: true },
            { id: "2", text: "Rising", correct: false },
          ],
        },
        {
          id: "f",
          description: "12 → 12.2 → 11.8 → 12.1 → 11.9",
          choices: [
            { id: "1", text: "Sideways", correct: true },
            { id: "2", text: "Strong rising", correct: false },
          ],
        },
      ],
    },
  ],
  quiz: [
    {
      id: "d5-q1",
      prompt: "The three basic movement labels we use today are…",
      choices: [
        { id: "a", text: "Rising, falling, sideways", correct: true },
        { id: "b", text: "Magic, luck, destiny", correct: false },
      ],
      explanation: "Keep the vocabulary simple and observational.",
    },
    {
      id: "d5-q2",
      prompt: "Labelling a chart as rising means…",
      choices: [
        {
          id: "a",
          text: "Price must continue rising forever",
          correct: false,
        },
        {
          id: "b",
          text: "In the window you are viewing, price generally moved up",
          correct: true,
        },
      ],
      explanation: "Direction labels describe the viewed window — they are not prophecies.",
    },
    {
      id: "d5-q3",
      prompt: "Why can the same asset look rising and sideways at once?",
      choices: [
        {
          id: "a",
          text: "Different time windows can show different structures",
          correct: true,
        },
        { id: "b", text: "Charts are always wrong", correct: false },
      ],
      explanation: "Timeframe/window choice changes what you see.",
    },
  ],
  quizPassScore: 2,
  evidencePrompt: "Name the three movement types and give one fictional example of each.",
  practiceMode: "chart_reading",
});

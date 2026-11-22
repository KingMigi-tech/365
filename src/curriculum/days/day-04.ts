import type { DayLesson } from "../types";

export const day04: DayLesson = {
  day: 4,
  title: "Time and price on a line chart",
  subtitle: "Axes first — before fancy patterns",
  status: "available",
  estimatedMinutes: 45,
  learningGoals: [
    "Identify the time axis and the price axis",
    "Read fictional price points on a simple line",
    "Explain what a line chart is summarising",
  ],
  teach: [
    {
      id: "d4-t1",
      title: "Charts are graphs of price over time",
      body: [
        "A basic line chart plots price on one axis and time on the other.",
        "Usually: horizontal axis = time (left → right = older → newer). Vertical axis = price (up = higher price).",
      ],
      callout: "Learn the axes before interpreting patterns. (Discovery #002)",
    },
    {
      id: "d4-t2",
      title: "Reading points",
      body: [
        "Each point pairs a moment in time with a price. Connecting the points makes a line that shows how price changed.",
        "Example (fictional): Day 1 = 10, Day 2 = 12, Day 3 = 11. The line rises then dips slightly.",
      ],
    },
    {
      id: "d4-t3",
      title: "What a line does not tell you alone",
      body: [
        "A simple line may show one price per period (often a closing price). It does not by itself show every trade inside that period.",
        "That is enough for today: time across, price up, line connects the dots.",
      ],
    },
  ],
  guidedPractice: [
    {
      id: "d4-p1",
      kind: "identify",
      prompt: "Use this fictional series: Mon 20, Tue 22, Wed 21, Thu 24, Fri 23.",
      scenarios: [
        {
          id: "s1",
          description: "Which axis usually shows time?",
          choices: [
            { id: "a", text: "Horizontal (left to right)", correct: true },
            { id: "b", text: "Vertical (bottom to top)", correct: false },
          ],
        },
        {
          id: "s2",
          description: "Which day shows the highest price in the series?",
          choices: [
            { id: "a", text: "Wednesday", correct: false },
            { id: "b", text: "Thursday", correct: true },
            { id: "c", text: "Monday", correct: false },
          ],
        },
        {
          id: "s3",
          description: "From Monday to Tuesday, price…",
          choices: [
            { id: "a", text: "Fell", correct: false },
            { id: "b", text: "Rose", correct: true },
          ],
        },
      ],
    },
  ],
  quiz: [
    {
      id: "d4-q1",
      prompt: "On a typical price line chart, the vertical axis shows…",
      choices: [
        { id: "a", text: "Price", correct: true },
        { id: "b", text: "Trader names", correct: false },
        { id: "c", text: "Guaranteed profit", correct: false },
      ],
      explanation: "Vertical = price; horizontal = time.",
    },
    {
      id: "d4-q2",
      prompt: "Moving right along the chart usually means…",
      choices: [
        { id: "a", text: "Going backward in time", correct: false },
        { id: "b", text: "Moving forward in time", correct: true },
      ],
      explanation: "Left is earlier; right is later.",
    },
    {
      id: "d4-q3",
      prompt: "A line connecting daily points mainly summarises…",
      choices: [
        {
          id: "a",
          text: "How a chosen price (often close) changed across days",
          correct: true,
        },
        { id: "b", text: "Every secret plan of every trader", correct: false },
      ],
      explanation: "The line tracks price over time — not hidden intentions.",
    },
  ],
  quizPassScore: 2,
  evidencePrompt: "Name the two chart axes and what each represents.",
};

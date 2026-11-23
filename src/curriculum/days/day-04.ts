import { defineLesson } from "../meta";

export const day04 = defineLesson({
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
      kind: "chart_identify",
      prompt:
        "Answer by tapping points on the fictional chart (or use the text buttons). Series: Mon 20, Tue 22, Wed 21, Thu 24, Fri 23.",
      points: [
        { label: "Mon", price: 20 },
        { label: "Tue", price: 22 },
        { label: "Wed", price: 21 },
        { label: "Thu", price: 24 },
        { label: "Fri", price: 23 },
      ],
      questions: [
        {
          id: "s1",
          prompt: "Tap the day with the highest price on this chart.",
          correctLabel: "Thu",
          hint: "Look for the highest point on the vertical (price) axis.",
          explanation: "Thursday is highest at 24 — vertical axis is price.",
        },
        {
          id: "s2",
          prompt: "Tap the day with the lowest price on this chart.",
          correctLabel: "Mon",
          hint: "Find the lowest plotted point.",
          explanation: "Monday is lowest at 20.",
        },
        {
          id: "s3",
          prompt: "After price rose from Monday to Tuesday, which day shows 22?",
          correctLabel: "Tue",
          hint: "Tuesday is the point after Monday on the time axis (left → right).",
          explanation: "Tuesday = 22 — moving right is later time.",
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
  practiceMode: "chart_reading",
  unlocksLab: "line_chart",
});

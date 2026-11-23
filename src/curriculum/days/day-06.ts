import { defineLesson } from "../meta";

export const day06 = defineLesson({
  day: 6,
  title: "Candlesticks: open, high, low, close",
  subtitle: "Four prices that build one candle",
  status: "available",
  estimatedMinutes: 50,
  learningGoals: [
    "Name open, high, low, and close (OHLC)",
    "Read a fictional candle without guessing",
    "State the OHLC invariant: low ≤ open/close ≤ high",
  ],
  teach: [
    {
      id: "d6-t1",
      title: "Four numbers for one period",
      body: [
        "A candlestick summarises trading for a chosen time period (for example one day) using four prices:",
        "Open — first price of the period. High — highest price. Low — lowest price. Close — last price of the period.",
      ],
      callout: "We use fictional numbers here. No live market feed in Phase 1.",
    },
    {
      id: "d6-t2",
      title: "Body and wicks (wick = shadow)",
      body: [
        "The thick part (body) sits between open and close. Thin lines (wicks) reach to the high and low.",
        "If close is above open, price finished higher than it started in that period. If close is below open, it finished lower. Colour coding comes next week — today focus on OHLC labels.",
      ],
    },
    {
      id: "d6-t3",
      title: "The rule that must never break",
      body: [
        "Low is always the smallest of the four. High is always the largest.",
        "Invariant: low ≤ min(open, close) ≤ max(open, close) ≤ high. If a chart breaks this, the data is wrong.",
      ],
    },
  ],
  guidedPractice: [
    {
      id: "d6-p1",
      kind: "label",
      prompt:
        "Fictional candle: Open 10, High 14, Low 9, Close 12. Which statement is correct?",
      diagram: "O=10  H=14  L=9  C=12  (body between 10 and 12; upper wick to 14; lower wick to 9)",
      labels: [
        { id: "a", text: "High is 12", correct: false },
        { id: "b", text: "Low is 9 and high is 14", correct: true },
        { id: "c", text: "Open is higher than the high", correct: false },
      ],
    },
  ],
  quiz: [
    {
      id: "d6-q1",
      prompt: "What does OHLC stand for?",
      choices: [
        { id: "a", text: "Open, High, Low, Close", correct: true },
        { id: "b", text: "Order, Hedge, Limit, Cash", correct: false },
        { id: "c", text: "Only Huge Long Contracts", correct: false },
      ],
      explanation: "Open, High, Low, Close — the four summary prices for a period.",
    },
    {
      id: "d6-q2",
      prompt: "Which statement must be true for valid OHLC?",
      choices: [
        { id: "a", text: "Low can be above the high", correct: false },
        {
          id: "b",
          text: "Low ≤ open and close ≤ high",
          correct: true,
        },
        { id: "c", text: "Close must equal open", correct: false },
      ],
      explanation: "High is max; low is min; open and close sit inside that range.",
    },
    {
      id: "d6-q3",
      prompt: "The candle body sits between…",
      choices: [
        { id: "a", text: "Open and close", correct: true },
        { id: "b", text: "Only the high and a random number", correct: false },
      ],
      explanation: "Body = distance between open and close; wicks reach high/low.",
    },
  ],
  quizPassScore: 2,
  evidencePrompt: "Label OHLC on a fictional candle and restate the invariant in your own words.",
  practiceMode: "chart_reading",
  unlocksLab: "ohlc",
});

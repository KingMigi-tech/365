import { defineLesson } from "../meta";

export const day07 = defineLesson({
  day: 7,
  title: "Weekly checkpoint and misconception review",
  subtitle: "Prove Week 1 understanding — then write a learning journal entry",
  status: "available",
  estimatedMinutes: 55,
  learningGoals: [
    "Revisit Week 1 concepts without memorised slogans",
    "Pass a ten-question checkpoint",
    "Log misunderstandings in the learning journal (product feedback stays optional)",
  ],
  teach: [
    {
      id: "d7-t1",
      title: "What Week 1 covered",
      body: [
        "Stock = ownership slice. ETF = basket package. Exchanges match buyers and sellers on price. Line charts: time across, price up. Direction: rising, falling, sideways. Candles: OHLC with a strict invariant.",
        "Today is a checkpoint — not a race. Repeat any weak day before moving on.",
      ],
    },
    {
      id: "d7-t2",
      title: "Common misconceptions",
      body: [
        "Diversification removes all risk — false. Charts predict the future by themselves — false. Colour of a candle matters more than OHLC numbers — not for this week.",
        "If something still feels fuzzy, write it in your learning journal after the quiz.",
      ],
      callout:
        "After the quiz, complete your learning journal. Product discovery feedback is optional — never required for global learners.",
    },
    {
      id: "d7-t3",
      title: "How to use the journals",
      body: [
        "Learning journal (required for Day 7 completion path): what you understood, what confused you, what exercise helped.",
        "Product feedback journal (optional): what would make The Journey clearer. Keep these separate so curriculum and product research do not get mixed. You are never forced to submit product feedback to advance.",
      ],
    },
  ],
  guidedPractice: [
    {
      id: "d7-p1",
      kind: "multiple_choice_practice",
      prompt: "Warm-up: which sequence matches our teaching order for charts?",
      choices: [
        {
          id: "a",
          text: "Axes → line chart → candlesticks → later tools",
          correct: true,
        },
        {
          id: "b",
          text: "Professional platform first → guess axes later",
          correct: false,
        },
      ],
      explanation:
        "We teach axes before advanced tools (Discovery D-002). Never skip prerequisites.",
    },
  ],
  quiz: [
    {
      id: "d7-q1",
      prompt: "A share of stock is…",
      choices: [
        { id: "a", text: "A unit of ownership in a company", correct: true },
        { id: "b", text: "Always a free physical product", correct: false },
      ],
      explanation: "Ownership unit — Day 1.",
    },
    {
      id: "d7-q2",
      prompt: "An ETF packages…",
      choices: [
        { id: "a", text: "A basket of holdings into one tradeable fund unit", correct: true },
        { id: "b", text: "Only one factory machine", correct: false },
      ],
      explanation: "Basket fund — Day 2.",
    },
    {
      id: "d7-q3",
      prompt: "Trades complete when buyers and sellers…",
      choices: [
        { id: "a", text: "Agree on price (and quantity)", correct: true },
        { id: "b", text: "Disagree forever", correct: false },
      ],
      explanation: "Agreement enables a match — Day 3.",
    },
    {
      id: "d7-q4",
      prompt: "On a typical line chart, time usually runs…",
      choices: [
        { id: "a", text: "Left to right on the horizontal axis", correct: true },
        { id: "b", text: "Only on the vertical axis", correct: false },
      ],
      explanation: "Time across — Day 4.",
    },
    {
      id: "d7-q5",
      prompt: "Sideways movement means…",
      choices: [
        {
          id: "a",
          text: "Price stays in a range without a clear rise or fall in that window",
          correct: true,
        },
        { id: "b", text: "Price must rise tomorrow", correct: false },
      ],
      explanation: "Range-bound description — Day 5.",
    },
    {
      id: "d7-q6",
      prompt: "OHLC high is…",
      choices: [
        { id: "a", text: "The highest price in the period", correct: true },
        { id: "b", text: "Always equal to the open", correct: false },
      ],
      explanation: "High = period maximum — Day 6.",
    },
    {
      id: "d7-q7",
      prompt: "Diversification…",
      choices: [
        {
          id: "a",
          text: "Can reduce concentration risk but not all market risk",
          correct: true,
        },
        { id: "b", text: "Guarantees profits", correct: false },
      ],
      explanation: "Helps with single-name risk — Day 2.",
    },
    {
      id: "d7-q8",
      prompt: "Price on the vertical axis means…",
      choices: [
        { id: "a", text: "Higher on the chart = higher price", correct: true },
        { id: "b", text: "Higher on the chart = earlier time", correct: false },
      ],
      explanation: "Vertical = price — Day 4.",
    },
    {
      id: "d7-q9",
      prompt: "Valid OHLC requires…",
      choices: [
        { id: "a", text: "low ≤ open/close ≤ high", correct: true },
        { id: "b", text: "low above high", correct: false },
      ],
      explanation: "Invariant — Day 6.",
    },
    {
      id: "d7-q10",
      prompt: "The Journey Week 1 practice uses…",
      choices: [
        {
          id: "a",
          text: "Educational fictional examples — not real-money brokerage",
          correct: true,
        },
        { id: "b", text: "Real deposits and leverage", correct: false },
      ],
      explanation: "Educational simulator path only — product constitution.",
    },
  ],
  quizPassScore: 7,
  evidencePrompt:
    "List one misconception you corrected this week. (Optional: note a product idea in Discovery — not required.)",
  requiresJournalOnComplete: true,
  practiceMode: "concept_only",
});

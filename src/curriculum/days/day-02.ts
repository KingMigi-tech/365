import { defineLesson } from "../meta";

export const day02 = defineLesson({
  day: 2,
  title: "What an ETF is",
  subtitle: "A basket of holdings in one tradeable package",
  status: "available",
  estimatedMinutes: 45,
  learningGoals: [
    "Define an ETF in plain language",
    "Contrast a single-company stock with a basket ETF",
    "Explain why diversification can reduce some (not all) risk",
  ],
  teach: [
    {
      id: "d2-t1",
      title: "ETF means exchange-traded fund",
      body: [
        "An ETF is a fund that holds a collection of investments (often many stocks) and trades on an exchange like a single share.",
        "Instead of picking one company, you can buy a slice of a whole basket in one step.",
      ],
      callout: "Think: one ticket that represents many seats — not one seat alone.",
    },
    {
      id: "d2-t2",
      title: "Stock vs ETF basket",
      body: [
        "A single-company stock rises or falls mainly with that one business.",
        "An ETF that holds many companies spreads that company-specific risk. If one holding struggles, others may offset it. This is called diversification.",
      ],
    },
    {
      id: "d2-t3",
      title: "Diversification is not magic",
      body: [
        "Diversification can reduce the impact of one company failing. It does not remove market-wide risk — when many assets fall together, baskets can fall too.",
        "For beginners: baskets help with concentration risk; they are not a guarantee of profit or safety.",
      ],
    },
  ],
  guidedPractice: [
    {
      id: "d2-p1",
      kind: "sort",
      prompt: "Sort each example as a single-company stock idea or a basket ETF idea.",
      categories: [
        { id: "stock", label: "One-company stock" },
        { id: "etf", label: "Basket ETF" },
      ],
      items: [
        { id: "1", text: "Shares of only Oceanic Shipping Co.", correctCategoryId: "stock" },
        {
          id: "2",
          text: "A fund holding 50 logistics companies worldwide",
          correctCategoryId: "etf",
        },
        { id: "3", text: "Ownership limited to one bakery chain", correctCategoryId: "stock" },
        {
          id: "4",
          text: "A package tracking a broad market index of many firms",
          correctCategoryId: "etf",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "d2-q1",
      prompt: "An ETF is best described as…",
      choices: [
        { id: "a", text: "A single company’s only factory", correct: false },
        {
          id: "b",
          text: "A fund that holds a basket of investments and trades on an exchange",
          correct: true,
        },
        { id: "c", text: "A government tax refund", correct: false },
      ],
      explanation: "ETFs package many holdings into one exchange-traded product.",
    },
    {
      id: "d2-q2",
      prompt: "Diversification mainly helps reduce…",
      choices: [
        { id: "a", text: "The risk of putting too much in one company", correct: true },
        { id: "b", text: "All possible losses forever", correct: false },
        { id: "c", text: "The need to understand any concepts", correct: false },
      ],
      explanation: "It reduces concentration risk — not every form of risk.",
    },
    {
      id: "d2-q3",
      prompt: "True or false: an ETF cannot fall in value because it holds many stocks.",
      choices: [
        { id: "a", text: "True — baskets never fall", correct: false },
        {
          id: "b",
          text: "False — broad markets can fall and so can ETFs",
          correct: true,
        },
      ],
      explanation: "Diversification does not eliminate market-wide declines.",
    },
  ],
  quizPassScore: 2,
  evidencePrompt:
    "Explain why holding a basket can reduce some risk compared with owning only one company.",
  practiceMode: "concept_only",
});

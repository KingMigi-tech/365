import type { DayLesson } from "../types";

export const day03: DayLesson = {
  day: 3,
  title: "How exchanges connect buyers and sellers",
  subtitle: "A transaction needs agreement on price",
  status: "available",
  estimatedMinutes: 45,
  learningGoals: [
    "Describe the role of an exchange at a high level",
    "Explain that trades happen when buyers and sellers agree",
    "Outline a simple transaction story",
  ],
  teach: [
    {
      id: "d3-t1",
      title: "Markets are meeting places for orders",
      body: [
        "An exchange is an organised marketplace where buyers and sellers can meet through orders.",
        "You rarely see the other person. Systems match people who want to buy with people who want to sell.",
      ],
    },
    {
      id: "d3-t2",
      title: "A trade needs a matching price",
      body: [
        "If buyers will only pay 10 and sellers will only accept 12, no trade happens yet.",
        "When someone agrees to the other’s price (or both meet in the middle), a transaction can occur.",
      ],
      callout: "No agreement on price → no completed trade.",
    },
    {
      id: "d3-t3",
      title: "Simple story of a trade",
      body: [
        "Amina wants to sell 1 share and will accept 25. Ben wants to buy 1 share and is willing to pay 25. The exchange matches them. Ownership of that share moves from Amina to Ben; money moves the other way.",
        "Prices you see on charts are records of such agreed transactions over time.",
      ],
    },
  ],
  guidedPractice: [
    {
      id: "d3-p1",
      kind: "multiple_choice_practice",
      prompt:
        "Buyer offers 18. Seller will only accept 20. What happens right now?",
      choices: [
        { id: "a", text: "A trade completes at 19 automatically", correct: false },
        {
          id: "b",
          text: "No trade yet — they have not agreed on a price",
          correct: true,
        },
        { id: "c", text: "The exchange forces the seller to accept 18", correct: false },
      ],
      explanation: "Without an agreed price, the orders do not match.",
    },
  ],
  quiz: [
    {
      id: "d3-q1",
      prompt: "What must buyers and sellers generally agree on to complete a trade?",
      choices: [
        { id: "a", text: "A price (and quantity)", correct: true },
        { id: "b", text: "Their favourite colour", correct: false },
        { id: "c", text: "A guaranteed future profit", correct: false },
      ],
      explanation: "Matching requires agreement on trade terms — especially price.",
    },
    {
      id: "d3-q2",
      prompt: "An exchange’s high-level role is to…",
      choices: [
        { id: "a", text: "Print money for traders", correct: false },
        {
          id: "b",
          text: "Provide an organised place/system for buyers and sellers to meet",
          correct: true,
        },
        { id: "c", text: "Promise that every order fills instantly at any price", correct: false },
      ],
      explanation: "Exchanges organise matching — they do not guarantee every wish-list price.",
    },
    {
      id: "d3-q3",
      prompt: "Chart prices you see later are mainly…",
      choices: [
        { id: "a", text: "Random decorations", correct: false },
        {
          id: "b",
          text: "Records of agreed transactions over time",
          correct: true,
        },
      ],
      explanation: "Displayed prices reflect trades (and quotes) from market activity.",
    },
  ],
  quizPassScore: 2,
  evidencePrompt: "Describe how a simple buyer–seller transaction happens on an exchange.",
};

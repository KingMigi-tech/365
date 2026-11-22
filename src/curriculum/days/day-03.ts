import { defineLesson } from "../meta";

export const day03 = defineLesson({
  day: 3,
  title: "How buyers and sellers agree on a price",
  subtitle: "A trade needs a meeting of minds — not a chart timeframe",
  status: "available",
  estimatedMinutes: 40,
  learningGoals: [
    "Describe an exchange as a place where buy and sell interest can meet",
    "Explain that a trade needs agreement on price (and quantity)",
    "Decide whether sample bids and asks would match",
  ],
  practiceMode: "concept_only",
  teach: [
    {
      id: "d3-t1",
      title: "Buyers want to pay; sellers want to receive",
      body: [
        "A buyer names (or accepts) a price they are willing to pay. A seller names (or accepts) a price they are willing to receive.",
        "An exchange is simply an organised system that helps those interests meet. You usually never see the other person.",
      ],
      callout: "Today is about price agreement — not candles, timeframes, or virtual orders.",
    },
    {
      id: "d3-t2",
      title: "No match → no trade",
      body: [
        "If the highest price a buyer will pay is below the lowest price a seller will accept, nothing completes yet.",
        "Example: buyer will pay at most 18; seller wants at least 20. They have not agreed. No trade.",
      ],
    },
    {
      id: "d3-t3",
      title: "When prices meet, ownership can change hands",
      body: [
        "Amina will accept 25 for one share. Ben is willing to pay 25. The system can match them. Money moves one way; the share moves the other.",
        "Later, charts summarise many of these agreed prices over time. First understand the meeting — then charts.",
      ],
    },
  ],
  guidedPractice: [
    {
      id: "d3-p1",
      kind: "price_match",
      prompt: "For each pair, decide whether a trade can happen right now.",
      scenarios: [
        {
          id: "s1",
          buyerBid: 18,
          sellerAsk: 20,
          question: "Buyer will pay up to 18. Seller wants at least 20.",
          choices: [
            { id: "a", text: "They match — trade completes at 19", correct: false },
            { id: "b", text: "No match yet — prices do not agree", correct: true },
            { id: "c", text: "Exchange forces the seller to accept 18", correct: false },
          ],
          explanation: "18 is below 20, so there is no agreed price yet.",
        },
        {
          id: "s2",
          buyerBid: 25,
          sellerAsk: 25,
          question: "Buyer will pay 25. Seller will accept 25.",
          choices: [
            { id: "a", text: "They can match — a trade can complete at 25", correct: true },
            { id: "b", text: "Impossible — buyers and sellers never meet", correct: false },
          ],
          explanation: "Same acceptable price means a match is possible.",
        },
        {
          id: "s3",
          buyerBid: 30,
          sellerAsk: 28,
          question: "Buyer will pay up to 30. Seller wants at least 28.",
          choices: [
            {
              id: "a",
              text: "A match is possible because the buyer’s max is at or above the seller’s min",
              correct: true,
            },
            { id: "b", text: "No match — 30 and 28 can never meet", correct: false },
          ],
          explanation: "When the buyer will pay at least what the seller requires, a trade can occur (exact fill rules come later).",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "d3-q1",
      prompt: "What must buyers and sellers generally agree on to complete a trade?",
      choices: [
        { id: "a", text: "A price (and quantity)", correct: true },
        { id: "b", text: "A favourite chart timeframe", correct: false },
        { id: "c", text: "A guaranteed future profit", correct: false },
      ],
      explanation: "Agreement on trade terms — especially price — enables a match. Timeframes are taught later.",
    },
    {
      id: "d3-q2",
      prompt: "Buyer max 10, seller min 12. What happens now?",
      choices: [
        { id: "a", text: "Automatic trade at 11", correct: false },
        { id: "b", text: "No completed trade yet", correct: true },
      ],
      explanation: "Without overlapping acceptable prices, there is no match yet.",
    },
    {
      id: "d3-q3",
      prompt: "An exchange’s high-level role is to…",
      choices: [
        { id: "a", text: "Print money for traders", correct: false },
        {
          id: "b",
          text: "Provide an organised system where buy and sell interest can meet",
          correct: true,
        },
      ],
      explanation: "Exchanges organise matching — they do not guarantee every wish-list price.",
    },
  ],
  quizPassScore: 2,
  evidencePrompt: "In your own words, explain when a buyer and seller can complete a trade.",
  reflectionPrompts: [
    "In your own words, explain when a buyer and seller can complete a trade.",
    "Where might you still confuse ‘price agreement’ with ‘reading a chart’?",
  ],
});

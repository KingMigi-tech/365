import { defineLesson } from "../meta";

export const day01 = defineLesson({
  day: 1,
  title: "What a stock is",
  subtitle: "Owning a slice of a company — not just buying a product",
  status: "available",
  estimatedMinutes: 45,
  learningGoals: [
    "Explain what a share of stock represents",
    "Contrast owning a share with buying a finished product",
    "Describe ownership in plain language without jargon",
  ],
  teach: [
    {
      id: "d1-t1",
      title: "A company can be split into shares",
      body: [
        "A stock (or share) is a small ownership unit of a company. If a company creates 100 equal shares and you buy 1, you own 1% of that company.",
        "You do not own the office chairs or the logo by yourself. You own a proportional claim on the business — its future profits and its value if someone else wants to buy your share later.",
      ],
      callout: "Stock = ownership slice. Product = something you consume or use up.",
    },
    {
      id: "d1-t2",
      title: "Buying a product vs buying a share",
      body: [
        "When you buy a phone, you pay money and receive a finished item. The store no longer owns that phone; you do. You can use it until it wears out.",
        "When you buy a share, you pay money and receive ownership in the company that might make phones (or anything else). You usually do not get a physical object. You get a stake that can rise or fall in value.",
      ],
    },
    {
      id: "d1-t3",
      title: "Why price can change",
      body: [
        "Share prices move when buyers and sellers agree on new prices. Good news, bad news, and changing expectations all affect how much people are willing to pay.",
        "For now, remember: owning a share is a claim on a business, not a receipt for a product sitting in your bag.",
      ],
    },
  ],
  guidedPractice: [
    {
      id: "d1-p1",
      kind: "compare",
      prompt: "Sort each example: owning a share vs buying a product.",
      leftLabel: "Owning a share",
      rightLabel: "Buying a product",
      options: [
        {
          id: "a",
          text: "You pay for a loaf of bread and eat it the same day",
          correctSide: "right",
        },
        {
          id: "b",
          text: "You buy 5 units of ownership in a bakery company",
          correctSide: "left",
        },
        {
          id: "c",
          text: "You receive a bicycle from an online shop",
          correctSide: "right",
        },
        {
          id: "d",
          text: "Your stake can gain or lose value as the company grows or struggles",
          correctSide: "left",
        },
      ],
    },
  ],
  quiz: [
    {
      id: "d1-q1",
      prompt: "A share of stock primarily represents…",
      choices: [
        { id: "a", text: "A coupon for a free product", correct: false },
        { id: "b", text: "A unit of ownership in a company", correct: true },
        { id: "c", text: "A guaranteed monthly salary", correct: false },
      ],
      explanation: "A share is an ownership unit — not a product coupon or a salary.",
    },
    {
      id: "d1-q2",
      prompt: "How is buying a share different from buying a product?",
      choices: [
        {
          id: "a",
          text: "A share is usually a stake in a business; a product is something you receive to use or consume",
          correct: true,
        },
        {
          id: "b",
          text: "They are identical — both always deliver a physical item",
          correct: false,
        },
        {
          id: "c",
          text: "Buying a share always includes free products forever",
          correct: false,
        },
      ],
      explanation: "Products are items you use; shares are ownership stakes that can change in value.",
    },
    {
      id: "d1-q3",
      prompt: "If a company has 200 equal shares and you own 2, roughly what fraction do you own?",
      choices: [
        { id: "a", text: "2%", correct: false },
        { id: "b", text: "1%", correct: true },
        { id: "c", text: "50%", correct: false },
      ],
      explanation: "2 ÷ 200 = 1%.",
    },
  ],
  quizPassScore: 2,
  evidencePrompt:
    "In your own words, explain what it means to own a stock — without copying a definition.",
  practiceMode: "concept_only",
});

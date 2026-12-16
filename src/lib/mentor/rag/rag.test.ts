import { describe, expect, it } from "vitest";
import { ingestAcademy } from "../knowledge";
import { LocalKnowledgeRetriever } from "../retrieval";
import {
  academyEntriesToDocuments,
  chunkDocument,
  createKnowledgeCorpus,
  createLocalHashEmbedding,
  createPendingEducationDocument,
  cosineSimilarity,
  isVagueFollowUp,
  stem,
  terms,
} from "./index";
import { createAcademyKnowledgeRuntime } from "./bootstrap";

describe("M9.2 RAG foundation", () => {
  it("stems and expands candle vocabulary for keyword retrieval", () => {
    expect(stem("candlesticks")).toBe("candlestick");
    expect(terms("How do candlesticks work?")).toEqual(expect.arrayContaining(["candlestick", "candle"]));
    expect(isVagueFollowUp("Tell me more")).toBe(true);
    expect(isVagueFollowUp("What is a stock?")).toBe(false);
  });

  it("chunks long text with overlap and keeps short authored passages whole", () => {
    const short = chunkDocument({
      documentId: "doc",
      sections: [{ id: "a", title: "A", text: "Short passage." }],
    });
    expect(short).toHaveLength(1);
    expect(short[0].id).toBe("a");

    const long = "Sentence one. ".repeat(80);
    const parts = chunkDocument({
      documentId: "doc",
      sections: [{ id: "b", title: "B", text: long }],
      maxChars: 200,
      overlap: 40,
    });
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every(part => part.text.length <= 240)).toBe(true);
  });

  it("produces normalized local embeddings and ranks similar text higher", async () => {
    const embedder = createLocalHashEmbedding(32);
    const [a, b, c] = await embedder.embed([
      "Candlesticks show open high low close",
      "Candle charts plot open high low close",
      "Budgeting tracks monthly expenses and rent",
    ]);
    expect(cosineSimilarity(a!, b!)).toBeGreaterThan(cosineSimilarity(a!, c!));
  });

  it("ingests Academy docs, versions changes, withdraws, deletes and reindexes", async () => {
    const entries = ingestAcademy("2026-12-08T00:00:00.000Z");
    const corpus = createKnowledgeCorpus();
    for (const document of academyEntriesToDocuments(entries, "2026-12-08T00:00:00.000Z")) corpus.ingest(document);
    expect(await corpus.reindex()).toBeGreaterThan(10);

    const first = corpus.getDocument("day-01")!;
    const revised = corpus.ingest({
      ...first,
      sections: first.sections.map((section, index) => index === 0
        ? { ...section, text: `${section.text}\n\nOwnership is not a loan.` }
        : section),
    });
    expect(revised.revision).toBe(2);
    expect(revised.contentDigest).not.toBe(first.contentDigest);
    await corpus.reindex();

    corpus.withdraw("day-01", "Replaced by clearer ownership wording");
    expect((await corpus.retrieve("What is a stock?")).every(hit => hit.document.id !== "day-01")).toBe(true);
    corpus.delete("day-01");
    expect(corpus.getDocument("day-01")).toBeUndefined();
    await corpus.reindex();
  });

  it("keeps external education pending until human approval", async () => {
    const corpus = createKnowledgeCorpus();
    const pending = createPendingEducationDocument({
      id: "edu-risk-01",
      title: "Position sizing basics",
      version: "1.0.0",
      text: "Risk a small fixed fraction of virtual equity on each practice plan. This is education, not advice.",
    });
    corpus.ingest(pending);
    await corpus.reindex();
    expect(await corpus.retrieve("position sizing equity risk")).toEqual([]);

    corpus.approve("edu-risk-01", "founder-reviewer", corpus.getDocument("edu-risk-01")!, "Approved trading education");
    await corpus.reindex();
    const hits = await corpus.retrieve("position sizing equity risk");
    expect(hits[0]?.document.id).toBe("edu-risk-01");
    expect(hits[0]?.document.approval.status).toBe("approved");
    expect(hits[0]?.chunk.metadata.href ?? null).toBeNull();
  });

  it("dedupes identical content digests and rejects weak compound-interest matches", async () => {
    const runtime = await createAcademyKnowledgeRuntime();
    const day01 = runtime.corpus.getDocument("day-01")!;
    const again = runtime.corpus.ingest(day01);
    expect(again.revision).toBe(day01.revision);

    const interest = await runtime.knowledge.search("What is compound interest?");
    expect(interest).toEqual([]);
    const stock = await runtime.knowledge.search("What is a stock?");
    expect(stock[0]?.entry.id).toBe("day-01");
    const candles = await runtime.knowledge.search("How do candlesticks work?");
    expect(candles[0]?.entry.id).toBe("day-06");
  });

  it("bounds retrieved tokens and never returns vague-follow-up hits", async () => {
    const runtime = await createAcademyKnowledgeRuntime();
    const hits = await runtime.corpus.retrieve("What is an ETF?", { limit: 3, tokenBudget: 120 });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.length).toBeLessThanOrEqual(3);
    expect(hits.reduce((sum, hit) => sum + hit.chunk.tokenEstimate, 0)).toBeLessThanOrEqual(120 + hits[0]!.chunk.tokenEstimate);
    expect(await runtime.corpus.retrieve("Tell me more")).toEqual([]);
  });

  it("keeps general knowledge retrieval separate from the LocalKnowledgeRetriever API surface", async () => {
    const entries = ingestAcademy("2026-12-08T00:00:00.000Z");
    const knowledge = new LocalKnowledgeRetriever(entries);
    expect(await knowledge.search("How do I budget?")).toEqual([]);
    expect((await knowledge.search("Explain diversification"))[0]?.entry.id).toBe("day-02");
  });
});

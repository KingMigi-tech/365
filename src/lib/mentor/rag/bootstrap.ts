import { ingestAcademy } from "../knowledge";
import { LocalKnowledgeRetriever, type KnowledgeRetriever, type SemanticRetriever } from "../retrieval";
import { academyEntriesToDocuments, createKnowledgeCorpus, isRetrievable, type KnowledgeCorpus } from "./corpus";

export type MentorKnowledgeRuntime = {
  corpus: KnowledgeCorpus;
  knowledge: KnowledgeRetriever;
};

/** Build the offline Academy RAG index once per process. External docs stay pending until approved. */
export async function createAcademyKnowledgeRuntime(
  ingestedAt = "2026-11-28T00:00:00.000Z",
): Promise<MentorKnowledgeRuntime> {
  const entries = ingestAcademy(ingestedAt);
  const corpus = createKnowledgeCorpus();
  for (const document of academyEntriesToDocuments(entries, ingestedAt)) corpus.ingest(document);
  await corpus.reindex();

  const semantic: SemanticRetriever = {
    async search(query, signal) {
      if (signal.aborted) throw new Error("aborted");
      const hits = await corpus.searchEntryIds(query);
      const max = hits[0]?.score ?? 0;
      return hits.map(hit => ({
        id: hit.id,
        score: max > 0 ? Math.max(0.75, Math.min(1, hit.score / max)) : 0,
      }));
    },
  };

  const base = new LocalKnowledgeRetriever(entries, semantic);
  // Knowledge answers must follow the corpus lifecycle (withdraw / delete), not only the static Academy bag.
  const knowledge: KnowledgeRetriever = {
    get(id) {
      const document = corpus.getDocument(id);
      if (!document || !isRetrievable(document)) return undefined;
      return base.get(id);
    },
    async search(query) {
      const hits = await base.search(query);
      return hits.filter(hit => {
        const document = corpus.getDocument(hit.entry.id);
        return Boolean(document && isRetrievable(document));
      });
    },
  };

  return { corpus, knowledge };
}

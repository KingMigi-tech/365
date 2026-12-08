import { knowledgeEntrySchema, type KnowledgeEntry } from "./knowledge";
import { z } from "zod";
import { isVagueFollowUp, rawTerms, terms } from "./rag/tokenize";
import { RAG_MIN_COVERAGE, RAG_MIN_LEXICAL_SCORE } from "./rag/schema";

export type RetrievalHit = { entry: KnowledgeEntry; score: number };
/** Scores must be normalized confidence in [0,1] by the future embedding adapter. */
export interface SemanticRetriever {
  search(query: string, signal: AbortSignal): Promise<ReadonlyArray<{ id: string; score: number }>>;
}
export interface KnowledgeRetriever {
  get(id: string): KnowledgeEntry | undefined;
  search(query: string): Promise<RetrievalHit[]>;
}

/** Prefer the relevant teaching step, so a risk question retains the risk qualification. */
export function rankTeachingPassages(entry: KnowledgeEntry, query: string) {
  const queryTerms = terms(query);
  return entry.passages.map((passage, index) => {
    const title = new Set(terms(passage.title));
    const body = new Set(terms(passage.text));
    return { passage, index, score: queryTerms.reduce((score, term) => score + (title.has(term) ? 4 : body.has(term) ? 1 : 0), 0) };
  }).sort((a, b) => b.score - a.score || a.index - b.index).map(hit => hit.passage);
}

function lexicalEntryScore(entry: KnowledgeEntry, query: string) {
  const queryTerms = terms(query);
  const contentTerms = rawTerms(query);
  const title = new Set(terms(entry.title));
  const body = new Set(terms([...entry.objectives, ...entry.passages.map(p => p.text)].join(" ")));
  const matchedContent = contentTerms.filter(term => {
    const expanded = new Set(terms(term));
    return [...expanded].some(part => title.has(part) || body.has(part));
  });
  const coverage = matchedContent.length / Math.max(1, contentTerms.length);
  const matched = queryTerms.filter(term => title.has(term) || body.has(term));
  const score = matched.reduce((sum, term) => sum + (title.has(term) ? 4 : 1), 0);
  const strong = score >= RAG_MIN_LEXICAL_SCORE && coverage >= RAG_MIN_COVERAGE;
  return strong ? score : 0;
}

/** RRF joins lexical and optional semantic ranks. No paid embedding or network implementation. */
export class LocalKnowledgeRetriever implements KnowledgeRetriever {
  private readonly entries: KnowledgeEntry[];
  constructor(entries: KnowledgeEntry[], private readonly semantic?: SemanticRetriever, private readonly semanticTimeoutMs = 250) {
    if (!Number.isFinite(semanticTimeoutMs) || semanticTimeoutMs < 1 || semanticTimeoutMs > 5000) throw new Error("Invalid semantic timeout");
    this.entries = entries.map(e => knowledgeEntrySchema.parse(e)).filter(e => e.source.reviewStatus !== "withdrawn");
    if (new Set(this.entries.map(e => e.id)).size !== this.entries.length) throw new Error("Duplicate knowledge IDs");
  }
  get(id: string) { const entry = this.entries.find(e => e.id === id); return entry && structuredClone(entry); }
  async search(query: string): Promise<RetrievalHit[]> {
    if (!query.trim() || query.length > 1000 || isVagueFollowUp(query)) return [];
    if (!rawTerms(query).length) return [];
    const lexical = this.entries.map(entry => ({
      id: entry.id,
      score: lexicalEntryScore(entry, query),
    })).filter(hit => hit.score > 0).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    let semantic: ReadonlyArray<{ id: string; score: number }> = [];
    // Semantic service outages must not remove available lexical evidence.
    if (this.semantic) {
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const raw = await Promise.race([
          this.semantic.search(query, controller.signal),
          new Promise<never>((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new Error("timeout")); }, this.semanticTimeoutMs); }),
        ]);
        semantic = z.array(z.object({ id: z.string().max(120), score: z.number().finite() }).strict()).max(100).parse(raw);
      } catch { controller.abort(); /* lexical fallback */ }
      finally { if (timer !== undefined) clearTimeout(timer); }
    }
    const known = new Set(this.entries.map(e => e.id));
    const semanticRanks = [...semantic].filter(hit => known.has(hit.id) && Number.isFinite(hit.score) && hit.score >= 0.75 && hit.score <= 1)
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
      .filter((hit, index, all) => all.findIndex(other => other.id === hit.id) === index);
    const fused = new Map<string, number>();
    // Lexical evidence leads: title-heavy scores beat broad review lessons that only match in the body.
    lexical.slice(0, 20).forEach((hit, index) => {
      fused.set(hit.id, (fused.get(hit.id) ?? 0) + hit.score + 2 / (60 + index + 1));
    });
    semanticRanks.slice(0, 20).forEach((hit, index) => {
      fused.set(hit.id, (fused.get(hit.id) ?? 0) + 1 / (60 + index + 1));
    });
    return [...fused].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3)
      .map(([id, score]) => ({ entry: this.get(id)!, score }));
  }
}

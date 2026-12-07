import { knowledgeEntrySchema, type KnowledgeEntry } from "./knowledge";
import { z } from "zod";

export type RetrievalHit = { entry: KnowledgeEntry; score: number };
/** Scores must be normalized confidence in [0,1] by the future embedding adapter. */
export interface SemanticRetriever {
  search(query: string, signal: AbortSignal): Promise<ReadonlyArray<{ id: string; score: number }>>;
}
export interface KnowledgeRetriever {
  get(id: string): KnowledgeEntry | undefined;
  search(query: string): Promise<RetrievalHit[]>;
}

const stopWords = new Set("a an the is are what how why to of in on for and or i me my explain like im i'm ten 10 please show another example deeper go test still don't understand teach from beginning do does did can could you your it its this that be say again tell more mean means work works about".split(" "));
function terms(value: string): string[] {
  return [...new Set((value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(word => word.length > 1 && !stopWords.has(word)))];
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
    if (!query.trim() || query.length > 1000) return [];
    const queryTerms = terms(query);
    const lexical = this.entries.map(entry => {
      const title = new Set(terms(entry.title));
      const body = new Set(terms([...entry.objectives, ...entry.passages.map(p => p.text)].join(" ")));
      const matched = queryTerms.filter(term => title.has(term) || body.has(term));
      const coverage = matched.length / Math.max(1, queryTerms.length);
      return { id: entry.id, score: coverage >= 0.5 ? matched.reduce((sum, term) => sum + (title.has(term) ? 4 : 1), 0) : 0 };
    }).filter(hit => hit.score > 0).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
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
    for (const ranking of [lexical, semanticRanks]) ranking.slice(0, 20).forEach((hit, index) => {
      fused.set(hit.id, (fused.get(hit.id) ?? 0) + 1 / (60 + index + 1));
    });
    return [...fused].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3)
      .map(([id, score]) => ({ entry: this.get(id)!, score }));
  }
}

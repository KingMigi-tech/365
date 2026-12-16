import type { ResearchSearchProvider, SearchHit } from "./provider";

/** Deterministic fixture provider — no network. */
export function createMockResearchProvider(hits: readonly SearchHit[], id = "mock-search"): ResearchSearchProvider {
  return {
    id,
    async fetchPage(url) {
      const hit = hits.find(item => item.url === url);
      return hit ? { url, text: hit.excerpt } : null;
    },
    async search(query, signal) {
      if (signal.aborted) throw new Error("aborted");
      const needle = query.toLowerCase();
      const matched = hits.filter(hit =>
        hit.title.toLowerCase().includes(needle.split(" ").at(-1) ?? "")
        || hit.excerpt.toLowerCase().includes("rate")
        || hit.excerpt.toLowerCase().includes("stock")
        || needle.length > 0,
      );
      return matched.length ? matched : hits.slice(0, 2);
    },
  };
}

export function createCountingProvider(hits: readonly SearchHit[]): ResearchSearchProvider & { callCount(): number } {
  let calls = 0;
  const inner = createMockResearchProvider(hits, "counting-search");
  return {
    id: "counting-search",
    fetchPage: inner.fetchPage,
    callCount: () => calls,
    async search(query, signal) {
      calls += 1;
      return inner.search(query, signal);
    },
  };
}

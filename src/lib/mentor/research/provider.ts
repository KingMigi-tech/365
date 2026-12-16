import { z } from "zod";
import type { CurrentFactsSearch } from "../web-evidence";
import { webEvidenceSchema } from "../web-evidence";
import { classifyDomain } from "./policy";
import { assertSafeResearchUrl, containsPromptInjection, sanitizeUntrustedText } from "./safety";
import {
  RESEARCH_MAX_SOURCES,
  researchSourceSchema,
  type ResearchSource,
} from "./schema";

export type SearchHit = {
  url: string;
  title: string;
  excerpt: string;
  publishedAt: string | null;
};

export interface ResearchSearchProvider {
  readonly id: string;
  /** Server-side allowlisted page fetch, including redirect/size/timeout checks. No snippet fallback. */
  fetchPage?(url: string, signal: AbortSignal): Promise<{ url: string; text: string } | null>;
  search(query: string, signal: AbortSignal): Promise<readonly SearchHit[]>;
}

/** Adapt the Stage C CurrentFactsSearch seam into the M9.3 provider interface. */
export function fromCurrentFactsSearch(search: CurrentFactsSearch, id = "current-facts"): ResearchSearchProvider {
  return {
    id,
    async search(query, signal) {
      const evidence = webEvidenceSchema.parse(await search.search(query, signal));
      return evidence.results.map(result => ({
        url: result.url,
        title: result.title,
        excerpt: result.excerpt,
        publishedAt: result.publishedAt,
      }));
    },
  };
}

export function normalizeSearchHits(
  hits: readonly SearchHit[],
  retrievedAt: string,
  providerId: string,
): ResearchSource[] {
  const sources: ResearchSource[] = [];
  for (const [index, hit] of hits.slice(0, RESEARCH_MAX_SOURCES).entries()) {
    const safety = assertSafeResearchUrl(hit.url);
    if (!safety.ok) {
      sources.push(researchSourceSchema.parse({
        id: `${providerId}-${index}`,
        url: "https://invalid.example/",
        title: sanitizeUntrustedText(hit.title, 300),
        domain: "invalid.example",
        publishedAt: hit.publishedAt,
        retrievedAt,
        excerpt: sanitizeUntrustedText(hit.excerpt),
        credibility: "blocked",
        credibilityScore: 0,
        allowed: false,
        blockReason: safety.reason,
      }));
      continue;
    }
    const classified = classifyDomain(safety.domain);
    const injected = containsPromptInjection(`${hit.title}\n${hit.excerpt}`);
    const allowed = classified.allowed && !injected;
    sources.push(researchSourceSchema.parse({
      id: `${providerId}-${index}`,
      url: safety.url.toString(),
      title: sanitizeUntrustedText(hit.title, 300),
      domain: safety.domain,
      publishedAt: hit.publishedAt && z.iso.datetime().safeParse(hit.publishedAt).success
        ? hit.publishedAt
        : null,
      retrievedAt,
      excerpt: sanitizeUntrustedText(hit.excerpt),
      credibility: injected ? "blocked" : classified.tier,
      credibilityScore: injected ? 0 : classified.score,
      allowed,
      blockReason: injected
        ? "Prompt-injection patterns in untrusted source text"
        : classified.allowed ? null : classified.reason,
    }));
  }
  return sources;
}

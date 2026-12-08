import { z } from "zod";

export const webEvidenceSchema = z.object({
  kind: z.literal("live_web"), provider: z.string().min(1), retrievedAt: z.iso.datetime(),
  results: z.array(z.object({ url: z.url(), title: z.string().max(300), excerpt: z.string().max(2000), publishedAt: z.iso.datetime().nullable() }).strict()).max(5),
}).strict();
export interface CurrentFactsSearch {
  /**
   * Server-owned implementation must enforce approved domains, redaction, timeout and quotas.
   * M9.3 wraps this seam via `fromCurrentFactsSearch` and adds credibility, SSRF and budget gates.
   */
  search(query: string, signal: AbortSignal): Promise<z.infer<typeof webEvidenceSchema>>;
}
export function webSearchCapability(provider?: CurrentFactsSearch) {
  return provider ? "configured-unverified" as const : "unavailable" as const;
}

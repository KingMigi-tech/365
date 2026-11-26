import "server-only";
import { createHash } from "node:crypto";
import { knowledgeEntrySchema, type KnowledgeEntry } from "./knowledge";
import { LocalKnowledgeRetriever } from "./retrieval";

export type KnowledgeRevision = { digest: string; revision: number; entry: KnowledgeEntry };
/** Complete approved snapshot in, immutable revision history out. No background job or database write. */
export function prepareAcademyUpdate(history: KnowledgeRevision[], incoming: KnowledgeEntry[]) {
  const entries = incoming.map(entry => knowledgeEntrySchema.parse(entry)).filter(entry => entry.source.reviewStatus === "reviewed");
  if (new Set(entries.map(entry => entry.id)).size !== entries.length) throw new Error("Duplicate incoming source");
  const next = structuredClone(history);
  const active = entries.map(entry => {
    // Ingestion time is operational metadata, not an educational revision.
    const normalized = { ...entry, source: { ...entry.source, ingestedAt: "" } };
    const digest = createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
    const previous = next.filter(row => row.entry.id === entry.id).at(-1);
    if (previous?.digest === digest) return previous;
    const row = { digest, revision: (previous?.revision ?? 0) + 1, entry };
    next.push(row);
    return row;
  });
  return { history: next, active, retriever: new LocalKnowledgeRetriever(active.map(row => row.entry)) };
}

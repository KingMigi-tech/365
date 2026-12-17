import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import type { KnowledgeEntry } from "../knowledge";
import { chunkDocument } from "./chunking";
import { cosineSimilarity, createLocalHashEmbedding, type EmbeddingProvider } from "./embeddings";
import {
  knowledgeChunkSchema,
  knowledgeDocumentSchema,
  RAG_MAX_CHUNKS,
  RAG_MAX_TOKENS,
  RAG_MIN_COVERAGE,
  RAG_MIN_LEXICAL_SCORE,
  type KnowledgeChunk,
  type KnowledgeDocument,
} from "./schema";
import { isVagueFollowUp, rawTerms, terms } from "./tokenize";

export type CorpusHit = {
  document: KnowledgeDocument;
  chunk: KnowledgeChunk;
  score: number;
  lexicalScore: number;
  vectorScore: number;
};

export type KnowledgeCorpus = {
  listDocuments(): KnowledgeDocument[];
  getDocument(id: string): KnowledgeDocument | undefined;
  ingest(document: Omit<KnowledgeDocument, "contentDigest" | "revision" | "createdAt" | "updatedAt"> & {
    contentDigest?: string;
    revision?: number;
    createdAt?: string;
    updatedAt?: string;
  }): KnowledgeDocument;
  approve(id: string, reviewer: string, reviewed: Pick<KnowledgeDocument, "revision" | "contentDigest">, reason?: string | null): KnowledgeDocument;
  reject(id: string, reviewer: string, reason: string): KnowledgeDocument;
  withdraw(id: string, reason: string): KnowledgeDocument;
  delete(id: string): void;
  reindex(embedder?: EmbeddingProvider): Promise<number>;
  retrieve(query: string, options?: { limit?: number; tokenBudget?: number }): Promise<CorpusHit[]>;
  /** Active Academy-compatible entry IDs for the extractive tutor. */
  searchEntryIds(query: string): Promise<Array<{ id: string; score: number }>>;
};

function digestSections(sections: KnowledgeDocument["sections"]): string {
  return bytesToHex(sha256(new TextEncoder().encode(JSON.stringify(sections))));
}

function activeApproval(document: KnowledgeDocument): boolean {
  return document.approval.status === "approved" ||
    (document.kind === "academy" && document.approval.status !== "withdrawn" && document.approval.status !== "rejected");
}

/** Academy authored lessons are searchable; external uploads require human approval first. */
export function isRetrievable(document: KnowledgeDocument): boolean {
  if (document.approval.status === "withdrawn" || document.approval.status === "rejected") return false;
  if (document.kind === "approved_education") return document.approval.status === "approved";
  return document.kind === "academy";
}

export function createKnowledgeCorpus(options: {
  embedder?: EmbeddingProvider;
  dimensions?: number;
} = {}): KnowledgeCorpus {
  let embedder = options.embedder ?? createLocalHashEmbedding(options.dimensions ?? 64);
  const documents = new Map<string, KnowledgeDocument>();
  const history = new Map<string, KnowledgeDocument[]>();
  let chunks: KnowledgeChunk[] = [];

  async function buildChunks(document: KnowledgeDocument): Promise<KnowledgeChunk[]> {
    const drafted = chunkDocument({
      documentId: document.id,
      sections: document.sections,
    }).map(chunk => knowledgeChunkSchema.parse({
      id: chunk.id,
      documentId: document.id,
      revision: document.revision,
      title: chunk.title,
      text: chunk.text,
      order: chunk.order,
      tokenEstimate: chunk.tokenEstimate,
      terms: terms(`${chunk.title} ${chunk.text}`),
      embedding: null,
      metadata: {
        kind: document.kind,
        href: document.source.href,
        version: document.version,
        approvalStatus: document.approval.status,
      },
    }));
    if (!isRetrievable(document)) return drafted;
    const vectors = await embedder.embed(drafted.map(chunk => `${chunk.title}\n${chunk.text}`));
    return drafted.map((chunk, index) => knowledgeChunkSchema.parse({
      ...chunk,
      embedding: [...vectors[index]!],
    }));
  }

  async function rebuildIndex() {
    const next: KnowledgeChunk[] = [];
    for (const document of documents.values()) {
      if (!isRetrievable(document)) continue;
      next.push(...await buildChunks(document));
    }
    chunks = next;
    return chunks.length;
  }

  return {
    listDocuments() {
      return [...documents.values()].map(document => structuredClone(document));
    },

    getDocument(id) {
      const document = documents.get(id);
      return document && structuredClone(document);
    },

    ingest(raw) {
      const now = new Date().toISOString();
      const contentDigest = digestSections(raw.sections);
      const previous = documents.get(raw.id);
      if (previous && previous.contentDigest === contentDigest && previous.version === raw.version && previous.title === raw.title && JSON.stringify(previous.source) === JSON.stringify(raw.source)) {
        return structuredClone(previous);
      }
      const revision = previous ? previous.revision + 1 : (raw.revision ?? 1);
      const contentChanged = Boolean(previous && (previous.contentDigest !== contentDigest || previous.version !== raw.version || previous.title !== raw.title || JSON.stringify(previous.source) !== JSON.stringify(raw.source)));
      // Changed external content must be re-approved; never inherit a prior approval.
      const approval = raw.kind === "approved_education" && (contentChanged || !previous)
        ? { status: "pending" as const, reviewer: null, reviewedAt: null, reason: "Content changed; awaiting human re-approval" }
        : raw.approval ?? previous?.approval ?? {
          status: raw.kind === "academy" ? "approved" as const : "pending" as const,
          reviewer: raw.kind === "academy" ? "academy-ingest" : null,
          reviewedAt: raw.kind === "academy" ? now : null,
          reason: null,
        };
      const document = knowledgeDocumentSchema.parse({
        ...raw,
        contentDigest,
        revision,
        createdAt: previous?.createdAt ?? raw.createdAt ?? now,
        updatedAt: now,
        approval,
      });
      if (previous) {
        const prior = history.get(raw.id) ?? [];
        prior.push(previous);
        history.set(raw.id, prior);
      }
      documents.set(document.id, document);
      // Index update is lazy via reindex for batch ingest; callers should reindex.
      chunks = chunks.filter(chunk => chunk.documentId !== document.id);
      return structuredClone(document);
    },

    approve(id, reviewer, reviewed, reason = null) {
      const current = documents.get(id);
      if (!current) throw new Error("Unknown knowledge document");
      if (!reviewed || reviewed.revision !== current.revision || reviewed.contentDigest !== current.contentDigest)
        throw new Error("Reviewed knowledge changed; review the current revision before approval");
      if (!reviewer.trim()) throw new Error("Knowledge approval requires a reviewer");
      if (current.kind === "approved_education" && current.approval.status === "pending" && !reviewer)
        throw new Error("External knowledge requires a human reviewer");
      const document = knowledgeDocumentSchema.parse({
        ...current,
        approval: {
          status: "approved",
          reviewer,
          reviewedAt: new Date().toISOString(),
          reason,
        },
        updatedAt: new Date().toISOString(),
      });
      documents.set(id, document);
      return structuredClone(document);
    },

    reject(id, reviewer, reason) {
      const current = documents.get(id);
      if (!current) throw new Error("Unknown knowledge document");
      const document = knowledgeDocumentSchema.parse({
        ...current,
        approval: { status: "rejected", reviewer, reviewedAt: new Date().toISOString(), reason },
        updatedAt: new Date().toISOString(),
      });
      documents.set(id, document);
      chunks = chunks.filter(chunk => chunk.documentId !== id);
      return structuredClone(document);
    },

    withdraw(id, reason) {
      const current = documents.get(id);
      if (!current) throw new Error("Unknown knowledge document");
      const document = knowledgeDocumentSchema.parse({
        ...current,
        approval: {
          status: "withdrawn",
          reviewer: current.approval.reviewer ?? "operator",
          reviewedAt: new Date().toISOString(),
          reason,
        },
        updatedAt: new Date().toISOString(),
      });
      documents.set(id, document);
      chunks = chunks.filter(chunk => chunk.documentId !== id);
      return structuredClone(document);
    },

    delete(id) {
      if (!documents.has(id)) throw new Error("Unknown knowledge document");
      documents.delete(id);
      history.delete(id);
      chunks = chunks.filter(chunk => chunk.documentId !== id);
    },

    async reindex(customEmbedder) {
      if (customEmbedder) embedder = customEmbedder;
      return rebuildIndex();
    },

    async retrieve(query, options = {}) {
      if (!query.trim() || query.length > 1000) return [];
      if (isVagueFollowUp(query)) return [];
      if (!chunks.length) await rebuildIndex();
      const limit = Math.min(options.limit ?? RAG_MAX_CHUNKS, RAG_MAX_CHUNKS);
      const tokenBudget = Math.min(options.tokenBudget ?? RAG_MAX_TOKENS, RAG_MAX_TOKENS);
      const queryTerms = terms(query);
      const contentTerms = rawTerms(query);
      if (!contentTerms.length) return [];
      const [queryVector] = await embedder.embed([query]);
      const scored = chunks.map(chunk => {
        const title = new Set(terms(chunk.title));
        const body = new Set(chunk.terms);
        const matchedContent = contentTerms.filter(term => {
          const expanded = new Set(terms(term));
          return [...expanded].some(part => title.has(part) || body.has(part));
        });
        const coverage = matchedContent.length / Math.max(1, contentTerms.length);
        const matched = queryTerms.filter(term => title.has(term) || body.has(term));
        const lexicalScore = matched.reduce((sum, term) => sum + (title.has(term) ? 4 : 1), 0);
        const vectorScore = chunk.embedding
          ? cosineSimilarity(queryVector!, Float32Array.from(chunk.embedding))
          : 0;
        const titleHits = matchedContent.filter(term => {
          const expanded = new Set(terms(term));
          return [...expanded].some(part => title.has(part));
        }).length;
        const strong = lexicalScore >= RAG_MIN_LEXICAL_SCORE && coverage >= RAG_MIN_COVERAGE;
        const semantic = vectorScore >= 0.82 && lexicalScore >= 1;
        if (!strong && !semantic) return null;
        const score = lexicalScore + vectorScore + titleHits * 3;
        return { chunk, lexicalScore, vectorScore, score };
      }).filter((hit): hit is NonNullable<typeof hit> => Boolean(hit))
        .sort((a, b) => b.score - a.score || a.chunk.documentId.localeCompare(b.chunk.documentId) || a.chunk.order - b.chunk.order);

      const hits: CorpusHit[] = [];
      let tokens = 0;
      const seenDocs = new Set<string>();
      const seenDigests = new Set<string>();
      for (const hit of scored) {
        const document = documents.get(hit.chunk.documentId);
        if (!document || !isRetrievable(document)) continue;
        if (seenDocs.has(document.id)) continue;
        // One approved payload per content digest, even under different document IDs.
        if (seenDigests.has(document.contentDigest)) continue;
        if (tokens + hit.chunk.tokenEstimate > tokenBudget && hits.length > 0) continue;
        hits.push({
          document: structuredClone(document),
          chunk: structuredClone(hit.chunk),
          score: hit.score,
          lexicalScore: hit.lexicalScore,
          vectorScore: hit.vectorScore,
        });
        seenDocs.add(document.id);
        seenDigests.add(document.contentDigest);
        tokens += hit.chunk.tokenEstimate;
        if (hits.length >= limit) break;
      }
      return hits;
    },

    async searchEntryIds(query) {
      const hits = await this.retrieve(query, { limit: 3, tokenBudget: RAG_MAX_TOKENS });
      const fused = new Map<string, number>();
      for (const [index, hit] of hits.entries()) {
        fused.set(hit.document.id, Math.max(fused.get(hit.document.id) ?? 0, hit.score / (1 + index * 0.1)));
      }
      return [...fused].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([id, score]) => ({ id, score }));
    },
  };
}

/** Convert ingested Academy knowledge entries into RAG documents. */
export function academyEntriesToDocuments(entries: readonly KnowledgeEntry[], ingestedAt: string): KnowledgeDocument[] {
  return entries.map(entry => knowledgeDocumentSchema.parse({
    id: entry.id,
    title: entry.title,
    version: entry.version,
    locale: "en",
    kind: "academy",
    approval: {
      status: entry.source.reviewStatus === "withdrawn" ? "withdrawn"
        : entry.source.reviewStatus === "reviewed" ? "approved" : "approved",
      reviewer: entry.source.reviewer ?? "academy-ingest",
      reviewedAt: entry.source.reviewedAt ?? ingestedAt,
      reason: entry.source.reviewStatus === "withdrawn" ? "Withdrawn Academy source" : null,
    },
    source: {
      origin: "academy_curriculum",
      path: entry.source.path,
      href: entry.source.href,
      license: "journey-academy",
    },
    contentDigest: digestSections(entry.passages.map(passage => ({
      id: passage.id, title: passage.title, text: passage.text,
    }))),
    sections: [
      ...entry.passages.map(passage => ({ id: passage.id, title: passage.title, text: passage.text })),
      ...entry.callouts.map(passage => ({ id: passage.id, title: passage.title, text: passage.text })),
    ],
    createdAt: ingestedAt,
    updatedAt: ingestedAt,
    revision: 1,
  }));
}

export function createPendingEducationDocument(input: {
  id: string;
  title: string;
  version: string;
  text: string;
  href?: string | null;
  path?: string | null;
  license?: string | null;
}): Omit<KnowledgeDocument, "contentDigest" | "revision" | "createdAt" | "updatedAt"> {
  const sections = [{ id: `${input.id}:body`, title: input.title, text: input.text }];
  return {
    id: input.id,
    title: input.title,
    version: input.version,
    locale: "en",
    kind: "approved_education",
    approval: { status: "pending", reviewer: null, reviewedAt: null, reason: null },
    source: {
      origin: "founder_approved_upload",
      path: input.path ?? null,
      href: input.href ?? null,
      license: input.license ?? null,
    },
    sections,
  };
}

export { activeApproval, digestSections };

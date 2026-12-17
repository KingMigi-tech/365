import { terms as retrievalTerms } from "../rag/tokenize";
import {
  MEMORY_EVIDENCE_TTL_MS,
  MEMORY_RELEVANCE_LIMIT,
  MEMORY_STORE_KEY,
  MEMORY_CONSENT_VERSION,
  digestQuestion,
  memoryEnvelopeSchema,
  memoryExportSchema,
  memoryRecordSchema,
  newMemoryId,
  newSubjectId,
  type MemoryEnvelope,
  type MemoryExport,
  type MemoryKind,
  type MemoryProvenance,
  type MemoryRecord,
} from "./schema";

export type RememberInput = {
  kind: MemoryKind;
  key: string;
  summary: string;
  tags?: readonly string[];
  confidence: number;
  provenance: MemoryProvenance;
  /** Prefer no expiry for preferences/goals/corrections; evidence kinds default to 90 days. */
  expiresAt?: string | null;
};

export interface LearnerMemoryStore {
  getEnvelope(): MemoryEnvelope;
  enableConsent(): MemoryEnvelope;
  revokeAndErase(): void;
  listActive(subjectId: string): MemoryRecord[];
  remember(subjectId: string, input: RememberInput): MemoryRecord;
  correct(subjectId: string, id: string, summary: string): MemoryRecord;
  delete(subjectId: string, id: string): void;
  export(subjectId: string): MemoryExport;
  /** Bounded retrieval for teaching. Never returns the full database. */
  retrieveRelevant(subjectId: string, query: string, limit?: number): MemoryRecord[];
  purgeExpired(now?: Date): number;
}

type Persistence = {
  read(): string | null;
  write(value: string): void;
  clear(): void;
};

const EVIDENCE_KINDS = new Set<MemoryKind>(["lesson", "mastery", "misconception", "question", "conversation"]);

function assertEducationalMemory(value: string) {
  if (/\b(pin|password|passcode|api.?key|secret|account number)\b|\b(bank balance|salary|income|debt|balance)\b.{0,30}\d|[$\u00a3\u20ac]\s*\d/i.test(value))
    throw new Error("Keep memory educational; do not store credentials or personal financial amounts.");
}

function emptyEnvelope(subjectId = newSubjectId()): MemoryEnvelope {
  return memoryEnvelopeSchema.parse({
    format: MEMORY_STORE_KEY,
    subjectId,
    consent: null,
    records: [],
    updatedAt: new Date().toISOString(),
  });
}

function assertSubject(envelope: MemoryEnvelope, subjectId: string) {
  if (envelope.subjectId !== subjectId) throw new Error("Memory subject isolation violation");
}

function isActive(record: MemoryRecord, now: Date) {
  if (record.deletedAt || record.supersededBy) return false;
  if (record.expiresAt && Date.parse(record.expiresAt) <= now.getTime()) return false;
  return true;
}

function terms(value: string): string[] {
  const expanded = value.replace(/learning objectives/gi, "goal")
    .replace(/put money aside/gi, "savings")
    .replace(/\blevel\b/gi, "difficulty");
  return retrievalTerms(expanded).filter(term => !["help", "review", "recall", "remind", "prefer", "learning"].includes(term));
}

function scoreRelevance(record: MemoryRecord, queryTerms: string[]): number {
  if (!queryTerms.length) return 0;
  const haystack = new Set(terms(`${record.kind} ${record.key} ${record.summary} ${record.tags.join(" ")}`));
  const matched = queryTerms.filter(term => haystack.has(term)).length;
  if (!matched) return 0;
  const coverage = matched / queryTerms.length;
  const kindBoost = record.kind === "correction" || record.kind === "misconception" ? 1.2
    : record.kind === "preference" || record.kind === "goal" ? 1.1 : 1;
  return coverage * record.confidence * kindBoost;
}

/** Isolated durable memory. Persistence is pluggable; identity is never taken from chat text. */
export function createLearnerMemoryStore(persistence: Persistence): LearnerMemoryStore {
  let cached: MemoryEnvelope | null = null;
  let cachedRaw: string | null = null;

  function load(): MemoryEnvelope {

    const raw = persistence.read();
    if (raw && raw === cachedRaw && cached) return structuredClone(cached);
    if (!raw) {
      cached ??= emptyEnvelope();
      if (cached.consent) cached = emptyEnvelope();
      return structuredClone(cached);
    }
    try {
      cached = memoryEnvelopeSchema.parse(JSON.parse(raw));
      cached.records = cached.records.filter(record => record.subjectId === cached!.subjectId);
      cachedRaw = raw;
      return structuredClone(cached);
    } catch {
      cached = emptyEnvelope();
      return structuredClone(cached);
    }
  }

  function save(envelope: MemoryEnvelope) {
    const next = memoryEnvelopeSchema.parse({ ...envelope, updatedAt: new Date().toISOString() });
    const serialized = JSON.stringify(next);
    persistence.write(serialized);
    cached = next;
    cachedRaw = serialized;
    if (typeof window !== "undefined") window.dispatchEvent(new Event("mentor-memory-changed"));
  }

  function requireConsent(envelope: MemoryEnvelope) {
    if (!envelope.consent?.enabled || envelope.consent.version !== MEMORY_CONSENT_VERSION)
      throw new Error("Mentor memory requires active consent");
  }

  return {
    getEnvelope() { return load(); },

    enableConsent() {
      const current = load();
      const envelope = memoryEnvelopeSchema.parse({
        ...current,
        consent: { enabled: true, version: MEMORY_CONSENT_VERSION, acceptedAt: new Date().toISOString() },
        records: current.records,
      });
      save(envelope);
      return envelope;
    },

    revokeAndErase() {
      cached = null;
      persistence.clear();
      if (typeof window !== "undefined") window.dispatchEvent(new Event("mentor-memory-changed"));
    },

    listActive(subjectId) {
      const envelope = load();
      assertSubject(envelope, subjectId);
      const now = new Date();
      return envelope.records.filter(record => isActive(record, now));
    },

    remember(subjectId, input) {
      assertEducationalMemory(JSON.stringify(input));
      const envelope = load();
      assertSubject(envelope, subjectId);
      requireConsent(envelope);
      const now = new Date();
      const expiresAt = input.expiresAt === undefined
        ? (EVIDENCE_KINDS.has(input.kind) ? new Date(now.getTime() + MEMORY_EVIDENCE_TTL_MS).toISOString() : null)
        : input.expiresAt;
      const candidate = memoryRecordSchema.parse({
        id: newMemoryId(),
        subjectId,
        kind: input.kind,
        key: input.key,
        summary: input.summary.trim(),
        tags: [...(input.tags ?? [])],
        confidence: input.confidence,
        provenance: input.provenance,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        expiresAt,
        supersededBy: null,
        deletedAt: null,
        version: 1,
      });

      const protectedRecord = envelope.records.find(record => record.key === candidate.key && isActive(record, now)
        && record.provenance.source === "learner" && candidate.provenance.source !== "learner");
      if (protectedRecord) return protectedRecord;
      const records = envelope.records.filter(record => !record.deletedAt && !record.supersededBy).map(record => {
        if (record.subjectId !== subjectId || record.key !== candidate.key || !isActive(record, now)) return record;
        // Contradiction / dedupe: identical summary renews; different summary supersedes.
        if (record.summary === candidate.summary) {
          return memoryRecordSchema.parse({
            ...record,
            confidence: Math.max(record.confidence, candidate.confidence),
            provenance: candidate.provenance.source === "learner" ? candidate.provenance : record.provenance,
            tags: [...new Set([...record.tags, ...candidate.tags])].slice(0, 12),
            updatedAt: now.toISOString(),
            expiresAt: candidate.expiresAt,
            version: record.version + 1,
          });
        }
        return memoryRecordSchema.parse({ ...record, supersededBy: candidate.id, updatedAt: now.toISOString() });
      });

      const renewed = records.find(record => record.key === candidate.key && isActive(record, now) && record.summary === candidate.summary);
      if (renewed) {
        save({ ...envelope, records });
        return renewed;
      }
      records.push(candidate);
      if (records.length > 500) throw new Error("Memory capacity reached");
      save({ ...envelope, records });
      return candidate;
    },

    correct(subjectId, id, summary) {
      assertEducationalMemory(summary);
      const envelope = load();
      assertSubject(envelope, subjectId);
      requireConsent(envelope);
      const now = new Date();
      const existing = envelope.records.find(record => record.id === id && record.subjectId === subjectId);
      if (!existing || !isActive(existing, now)) throw new Error("Memory not found");
      const corrected = memoryRecordSchema.parse({
        id: newMemoryId(),
        subjectId,
        kind: "correction",
        key: existing.key,
        summary: summary.trim(),
        tags: [...new Set([...existing.tags, "corrected"])].slice(0, 12),
        confidence: 1,
        provenance: { source: "learner", detail: `corrects:${existing.id}` },
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        expiresAt: null,
        supersededBy: null,
        deletedAt: null,
        version: existing.version + 1,
      });
      const records = envelope.records.map(record =>
        record.id === existing.id
          ? memoryRecordSchema.parse({ ...record, supersededBy: corrected.id, updatedAt: now.toISOString() })
          : record);
      records.push(corrected);
      save({ ...envelope, records });
      return corrected;
    },

    delete(subjectId, id) {
      const envelope = load();
      assertSubject(envelope, subjectId);
      requireConsent(envelope);
      const now = new Date().toISOString();
      let found = false;
      const records = envelope.records.map(record => {
        if (record.id !== id || record.subjectId !== subjectId) return record;
        found = true;
        return memoryRecordSchema.parse({ ...record, deletedAt: now, updatedAt: now });
      });
      if (!found) throw new Error("Memory not found");
      save({ ...envelope, records });
    },

    export(subjectId) {
      const envelope = load();
      assertSubject(envelope, subjectId);
      return memoryExportSchema.parse({
        exportedAt: new Date().toISOString(),
        consentVersion: envelope.consent?.version ?? null,
        subjectId,
        records: envelope.records.filter(record => record.subjectId === subjectId && isActive(record, new Date())),
      });
    },

    retrieveRelevant(subjectId, query, limit = MEMORY_RELEVANCE_LIMIT) {
      const envelope = load();
      assertSubject(envelope, subjectId);
      if (!envelope.consent?.enabled) return [];
      const capped = Math.min(Math.max(1, limit), MEMORY_RELEVANCE_LIMIT);
      const now = new Date();
      const queryTerms = terms(query);
      return envelope.records
        .filter(record => isActive(record, now))
        .map(record => ({ record, score: scoreRelevance(record, queryTerms) }))
        .filter(hit => hit.score > 0)
        .sort((a, b) => b.score - a.score || b.record.updatedAt.localeCompare(a.record.updatedAt))
        .slice(0, capped)
        .map(hit => hit.record);
    },

    purgeExpired(now = new Date()) {
      const envelope = load();
      let removed = 0;
      const records = envelope.records.map(record => {
        if (record.deletedAt || !record.expiresAt || Date.parse(record.expiresAt) > now.getTime()) return record;
        removed += 1;
        return memoryRecordSchema.parse({ ...record, deletedAt: now.toISOString(), updatedAt: now.toISOString() });
      });
      if (removed) save({ ...envelope, records });
      return removed;
    },
  };
}

/** In-memory persistence for tests. Each store instance is isolated. */
export function createMemoryPersistence(): Persistence {
  let value: string | null = null;
  return {
    read() { return value; },
    write(next) { value = next; },
    clear() { value = null; },
  };
}

export function createLocalMemoryPersistence(
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): Persistence {
  const backend = storage ?? (typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage);
  if (!backend) return createMemoryPersistence();
  return {
    read() { return backend.getItem(MEMORY_STORE_KEY); },
    write(value) { backend.setItem(MEMORY_STORE_KEY, value); if (typeof window !== "undefined") window.dispatchEvent(new Event("mentor-memory-changed")); },
    clear() { backend.removeItem(MEMORY_STORE_KEY); if (typeof window !== "undefined") window.dispatchEvent(new Event("mentor-memory-changed")); },
  };
}

export { digestQuestion };

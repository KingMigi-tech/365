import { terms } from "./tokenize";

/** Optional remote/provider embedding. Scores must be finite; callers enforce timeouts. */
export interface EmbeddingProvider {
  readonly id: string;
  readonly dimensions: number;
  embed(texts: readonly string[], signal?: AbortSignal): Promise<ReadonlyArray<Float32Array>>;
}

/** Deterministic hashed bag-of-terms embedding. No network and no paid model. */
export function createLocalHashEmbedding(dimensions = 64): EmbeddingProvider {
  if (!Number.isInteger(dimensions) || dimensions < 8 || dimensions > 512) throw new Error("Invalid embedding dimensions");
  return {
    id: "local-hash-v1",
    dimensions,
    async embed(texts) {
      return texts.map(text => {
        const vector = new Float32Array(dimensions);
        const bag = terms(text);
        if (!bag.length) return vector;
        for (const term of bag) {
          let hash = 2166136261;
          for (let index = 0; index < term.length; index += 1) {
            hash ^= term.charCodeAt(index);
            hash = Math.imul(hash, 16777619);
          }
          const slot = hash >>> 0;
          const sign = (slot & 1) === 0 ? 1 : -1;
          vector[slot % dimensions] += sign;
        }
        return normalize(vector);
      });
    },
  };
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  for (let index = 0; index < a.length; index += 1) dot += a[index]! * b[index]!;
  return Math.max(0, Math.min(1, dot));
}

function normalize(vector: Float32Array): Float32Array {
  let norm = 0;
  for (let index = 0; index < vector.length; index += 1) norm += vector[index]! * vector[index]!;
  if (norm <= 0) return vector;
  const scale = 1 / Math.sqrt(norm);
  for (let index = 0; index < vector.length; index += 1) vector[index]! *= scale;
  return vector;
}

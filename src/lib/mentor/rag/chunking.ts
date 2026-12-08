import { estimateTokens } from "./tokenize";

export type TextChunk = {
  id: string;
  title: string;
  text: string;
  order: number;
  tokenEstimate: number;
};

const DEFAULT_MAX_CHARS = 800;
const DEFAULT_OVERLAP = 80;

/**
 * Semantic-ish chunking: keep authored passages intact when short; otherwise split on
 * blank lines / sentences with a small overlap so qualifiers are not orphaned.
 */
export function chunkDocument(input: {
  documentId: string;
  sections: ReadonlyArray<{ id?: string; title?: string; text: string }>;
  maxChars?: number;
  overlap?: number;
}): TextChunk[] {
  const maxChars = input.maxChars ?? DEFAULT_MAX_CHARS;
  const overlap = input.overlap ?? DEFAULT_OVERLAP;
  if (maxChars < 120 || overlap < 0 || overlap >= maxChars) throw new Error("Invalid chunking bounds");

  const chunks: TextChunk[] = [];
  let order = 0;
  for (const [sectionIndex, section] of input.sections.entries()) {
    const title = section.title?.trim() || `Section ${sectionIndex + 1}`;
    const text = section.text.trim();
    if (!text) continue;
    if (text.length <= maxChars) {
      chunks.push({
        id: section.id ?? `${input.documentId}:c${order}`,
        title,
        text,
        order,
        tokenEstimate: estimateTokens(`${title}\n${text}`),
      });
      order += 1;
      continue;
    }
    const parts = splitLong(text, maxChars, overlap);
    for (const [partIndex, part] of parts.entries()) {
      chunks.push({
        id: `${section.id ?? input.documentId}:c${order}:${partIndex}`,
        title,
        text: part,
        order,
        tokenEstimate: estimateTokens(`${title}\n${part}`),
      });
      order += 1;
    }
  }
  return chunks;
}

function splitLong(text: string, maxChars: number, overlap: number): string[] {
  const blocks = text.split(/\n{2,}/).map(block => block.trim()).filter(Boolean);
  const units = blocks.length > 1 ? blocks : text.split(/(?<=[.!?])\s+/).map(unit => unit.trim()).filter(Boolean);
  const parts: string[] = [];
  let current = "";
  for (const unit of units) {
    if (!current) {
      current = unit;
      continue;
    }
    if (`${current}\n\n${unit}`.length <= maxChars) {
      current = `${current}\n\n${unit}`;
      continue;
    }
    parts.push(current);
    const tail = current.slice(Math.max(0, current.length - overlap)).trim();
    current = tail ? `${tail}\n\n${unit}` : unit;
    if (current.length > maxChars) {
      for (let index = 0; index < unit.length; index += maxChars - overlap) {
        parts.push(unit.slice(index, index + maxChars));
      }
      current = "";
    }
  }
  if (current) parts.push(current);
  return parts;
}

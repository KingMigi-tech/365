import { estimateTokens } from "../rag/tokenize";

export type CompressibleTurn = { role: "user" | "assistant"; text: string };

/**
 * Keep only the latest turns and truncate long messages so Live/teaching
 * never re-sends full conversation history.
 */
export function compressConversation(
  turns: readonly CompressibleTurn[],
  options: { maxTurns?: number; maxCharsPerTurn?: number; maxTotalChars?: number } = {},
) {
  const maxTurns = options.maxTurns ?? 6;
  const maxCharsPerTurn = options.maxCharsPerTurn ?? 400;
  const maxTotalChars = options.maxTotalChars ?? 1800;
  const selected = turns.slice(-maxTurns).map(turn => ({
    role: turn.role,
    text: turn.text.trim().slice(0, maxCharsPerTurn),
  }));
  let total = 0;
  const kept: CompressibleTurn[] = [];
  for (let index = selected.length - 1; index >= 0; index -= 1) {
    const turn = selected[index]!;
    if (total + turn.text.length > maxTotalChars && kept.length > 0) break;
    kept.unshift(turn);
    total += turn.text.length;
  }
  return {
    turns: kept,
    tokenEstimate: estimateTokens(kept.map(turn => turn.text).join("\n")),
    droppedTurns: Math.max(0, turns.length - kept.length),
  };
}

/** Bound retrieved knowledge so documents are never shipped whole to a model. */
export function compressKnowledgeExcerpts(
  excerpts: ReadonlyArray<{ id: string; text: string }>,
  options: { maxExcerpts?: number; maxChars?: number } = {},
) {
  const maxExcerpts = options.maxExcerpts ?? 3;
  const maxChars = options.maxChars ?? 2400;
  const selected = [];
  let used = 0;
  for (const excerpt of excerpts.slice(0, maxExcerpts)) {
    const text = excerpt.text.trim();
    if (!text) continue;
    const room = maxChars - used;
    if (room <= 0) break;
    const clipped = text.slice(0, room);
    selected.push({ id: excerpt.id, text: clipped });
    used += clipped.length;
  }
  return {
    excerpts: selected,
    tokenEstimate: estimateTokens(selected.map(item => item.text).join("\n")),
    truncated: selected.length < Math.min(excerpts.length, maxExcerpts) || used >= maxChars,
  };
}

/** Bound learner memory hints — never send the memory database. */
export function compressMemoryHints(
  summaries: readonly string[],
  options: { maxItems?: number; maxChars?: number } = {},
) {
  const maxItems = options.maxItems ?? 8;
  const maxChars = options.maxChars ?? 800;
  const selected: string[] = [];
  let used = 0;
  for (const summary of summaries.slice(0, maxItems)) {
    const text = summary.trim().slice(0, 160);
    if (!text) continue;
    if (used + text.length > maxChars && selected.length > 0) break;
    selected.push(text);
    used += text.length;
  }
  return {
    hints: selected,
    tokenEstimate: estimateTokens(selected.join(" · ")),
    omitted: Math.max(0, summaries.length - selected.length),
  };
}

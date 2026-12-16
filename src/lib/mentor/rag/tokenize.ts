/** Shared lexical helpers for keyword retrieval and local embeddings. */

const stopWords = new Set(`a an the is are was were be been being what how why who whom which to of in on for and or but if then than so as at by from with into over after before about against between through during without within along upon onto off up down out when where while can could should would may might must will just also only own same such both each few more most other some any no nor not too very than that this these those i me my we our you your he she it its they them their im i'm ive i've id i'd dont don't doesnt doesn't didnt didn't wont won't cant can't isnt isn't arent aren't wasnt wasn't werent weren't explain like ten 10 please show another example deeper go test still understand teach beginning do does did say again tell more mean means work works working different required formed appear matter describe cover prove understanding revisit common rule`.split(" "));

/** Curriculum aliases expand short query forms onto authored wording. */
const aliases: Record<string, readonly string[]> = {
  promise: ["guarantee", "promises", "prophecy", "predict", "prediction"],
  promises: ["promise", "guarantee"],
  gains: ["rising", "future", "gain"],
  trend: ["movement", "direction", "rising", "falling"],
  ohlc: ["open", "high", "low", "close", "invariant", "rule"],
  shadow: ["wick", "wicks"],
  wick: ["shadow", "wicks"],
  wicks: ["wick", "shadow"],
  direction: ["trend", "movement", "rising", "falling", "sideways"],
  describe: ["description", "label", "labelling"],
  window: ["timeframe", "period", "span"],
  timeframe: ["window", "period"],
  appear: ["across", "axes", "axis", "time"],
  plot: ["graph", "charts", "chart"],
  formed: ["agree", "agreement", "match", "meeting", "price"],
  required: ["needs", "need", "agreement", "agree"],
  trade: ["match", "exchange", "agreement", "price"],
  different: ["contrast", "versus", "vs", "basket"],
  rule: ["invariant", "ohlc", "must"],
  cover: ["covered", "week", "checkpoint"],
  covered: ["cover", "week", "checkpoint"],
  prove: ["checkpoint", "understanding", "quiz"],
  understanding: ["checkpoint", "week"],
  revisit: ["misconceptions", "misconception", "common"],
  misconceptions: ["misconception", "revisit", "common"],
  misconception: ["misconceptions", "revisit"],
  journal: ["learning", "journals"],
  week: ["checkpoint", "weekly"],
  candle: ["candlestick", "candles"],
  candles: ["candlestick", "candle"],
  candlestick: ["candle", "candles"],
  candlesticks: ["candlestick", "candle", "candles"],
  stock: ["stocks", "share", "shares", "company"],
  stocks: ["stock", "share", "shares"],
  etf: ["etfs", "fund", "basket"],
  etfs: ["etf", "fund", "basket"],
  diversify: ["diversification", "diversified"],
  diversification: ["diversify", "diversified"],
};

export function stem(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("ing") && word.length > 5) return word.slice(0, -3);
  if (/(?:ch|sh|ss|x|z)es$/.test(word) && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("s") && word.length > 3 && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

export function rawTerms(value: string): string[] {
  return (value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(word => word.length > 1 && !stopWords.has(word));
}

/** Deduplicated query/document terms with stemming and light aliases. */
export function terms(value: string): string[] {
  const out = new Set<string>();
  for (const word of rawTerms(value)) {
    const rooted = stem(word);
    out.add(word);
    out.add(rooted);
    for (const alias of aliases[word] ?? aliases[rooted] ?? []) {
      out.add(alias);
      out.add(stem(alias));
    }
  }
  return [...out];
}

/** True when the query has no content terms after stop-word removal (vague follow-up). */
export function isVagueFollowUp(query: string): boolean {
  return rawTerms(query).length === 0;
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.trim().split(/\s+/).length * 1.3));
}

import type { CredibilityTier } from "./schema";

/** Prefer official, exchange, regulatory, academic and credible education hosts. */
export const PRIORITY_DOMAIN_RULES: ReadonlyArray<{
  pattern: RegExp;
  tier: Exclude<CredibilityTier, "unknown" | "blocked">;
  score: number;
}> = [
  { pattern: /(^|\.)sec\.gov$/i, tier: "official_regulator", score: 1 },
  { pattern: /(^|\.)federalreserve\.gov$/i, tier: "official_regulator", score: 1 },
  { pattern: /(^|\.)treasury\.gov$/i, tier: "official_regulator", score: 1 },
  { pattern: /(^|\.)fca\.org\.uk$/i, tier: "official_regulator", score: 1 },
  { pattern: /(^|\.)esma\.europa\.eu$/i, tier: "official_regulator", score: 0.98 },
  { pattern: /(^|\.)investor\.gov$/i, tier: "official_regulator", score: 0.98 },
  { pattern: /(^|\.)finra\.org$/i, tier: "official_regulator", score: 0.95 },
  { pattern: /(^|\.)nyse\.com$/i, tier: "exchange", score: 0.95 },
  { pattern: /(^|\.)nasdaq\.com$/i, tier: "exchange", score: 0.95 },
  { pattern: /(^|\.)cmegroup\.com$/i, tier: "exchange", score: 0.92 },
  { pattern: /(^|\.)edu$/i, tier: "academic", score: 0.9 },
  { pattern: /(^|\.)investopedia\.com$/i, tier: "credible_education", score: 0.72 },
  { pattern: /(^|\.)khanacademy\.org$/i, tier: "credible_education", score: 0.78 },
  { pattern: /(^|\.)bis\.org$/i, tier: "official_docs", score: 0.94 },
  { pattern: /(^|\.)imf\.org$/i, tier: "official_docs", score: 0.94 },
  { pattern: /(^|\.)worldbank\.org$/i, tier: "official_docs", score: 0.9 },
];

/** Hosts never used for Mentor research answers. */
export const BLOCKED_DOMAIN_PATTERNS: readonly RegExp[] = [
  /(^|\.)bit\.ly$/i,
  /(^|\.)tinyurl\.com$/i,
  /(^|\.)t\.co$/i,
  /(^|\.)localhost$/i,
  /(^|\.)local$/i,
  /(^|\.)internal$/i,
  /(^|\.)onion$/i,
];

export function classifyDomain(hostname: string): {
  tier: CredibilityTier;
  score: number;
  allowed: boolean;
  reason: string | null;
} {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  for (const pattern of BLOCKED_DOMAIN_PATTERNS) {
    if (pattern.test(host)) {
      return { tier: "blocked", score: 0, allowed: false, reason: "Blocked or unsafe host class" };
    }
  }
  for (const rule of PRIORITY_DOMAIN_RULES) {
    if (rule.pattern.test(host)) {
      return { tier: rule.tier, score: rule.score, allowed: true, reason: null };
    }
  }
  // Unknown public hosts may be fetched only if the provider already allowlisted them;
  // default policy keeps them out of grounded Mentor answers.
  return {
    tier: "unknown",
    score: 0.2,
    allowed: false,
    reason: "Host is outside the priority credibility allowlist",
  };
}

export function isPriorityDomain(hostname: string): boolean {
  const classified = classifyDomain(hostname);
  return classified.allowed && classified.tier !== "unknown" && classified.tier !== "blocked";
}

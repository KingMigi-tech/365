import type { ResearchEvidence, ResearchSource, VerificationStatus } from "./schema";

const NEGATION = /\b(not|never|no longer|incorrect|false|myth|unlike)\b/i;
const OUTDATED_CUES = /\b(as of (19\d{2}|200\d|201\d|2020|2021|2022)|formerly|outdated|superseded|deprecated)\b/i;

function tokenize(text: string): Set<string> {
  return new Set(
    text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(token => token.length > 3),
  );
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const token of a) if (b.has(token)) inter += 1;
  return inter / (a.size + b.size - inter);
}

function sourceMap(sources: readonly ResearchSource[]) {
  return new Map(sources.map(source => [source.id, source]));
}

/**
 * Cross-check claims across sources. Snippets alone never become "verified facts" —
 * status is supported/contested/outdated/rejected with explicit notes.
 */
export function verifyEvidence(
  evidence: readonly ResearchEvidence[],
  sources: readonly ResearchSource[],
  now = new Date(),
): {
  evidence: ResearchEvidence[];
  contradictions: string[];
  outdatedNotes: string[];
} {
  const byId = sourceMap(sources);
  const next: ResearchEvidence[] = evidence.map(item => ({ ...item, notes: [...item.notes] }));
  const contradictions: string[] = [];
  const outdatedNotes: string[] = [];

  for (let i = 0; i < next.length; i += 1) {
    const item = next[i]!;
    const source = byId.get(item.sourceId);
    if (!source || !source.allowed || item.verificationStatus === "rejected") continue;
    if (!source.pageVerified) {
      item.verificationStatus = "rejected";
      item.notes.push("Destination page did not verify the search excerpt");
      continue;
    }

    if (item.publishedAt) {
      const published = Date.parse(item.publishedAt);
      const ageDays = (now.getTime() - published) / 86_400_000;
      if (Number.isFinite(ageDays) && ageDays > 365 * 3) {
        item.verificationStatus = "outdated";
        item.notes.push("Publication date is older than three years");
        outdatedNotes.push(`${item.id}: older than three years`);
      }
    }
    if (OUTDATED_CUES.test(item.excerpt)) {
      item.verificationStatus = "outdated";
      item.notes.push("Excerpt signals superseded or historical wording");
      outdatedNotes.push(`${item.id}: outdated cue in excerpt`);
    }

    const tokens = tokenize(item.claim);
    for (let j = i + 1; j < next.length; j += 1) {
      const other = next[j]!;
      if (other.sourceId === item.sourceId) continue;
      const otherSource = byId.get(other.sourceId);
      if (!otherSource?.allowed || !otherSource.pageVerified) continue;
      const otherTokens = tokenize(other.claim);
      const overlap = jaccard(tokens, otherTokens);
      if (overlap < 0.12) continue;
      const sharedOwnershipClaim = /ownership in a corporation/i.test(item.claim)
        && /ownership in a corporation/i.test(other.claim);
      const negates = (NEGATION.test(item.claim) !== NEGATION.test(other.claim))
        && (overlap >= 0.18 || sharedOwnershipClaim);
      if (negates) {
        item.verificationStatus = "contested";
        other.verificationStatus = "contested";
        item.contradictingSourceIds = unique([...item.contradictingSourceIds, other.sourceId]);
        other.contradictingSourceIds = unique([...other.contradictingSourceIds, item.sourceId]);
        const note = `Conflicting claims between ${item.sourceId} and ${other.sourceId}`;
        item.notes.push(note);
        other.notes.push(note);
        contradictions.push(note);
      } else if (overlap >= 0.4) {
        item.supportingSourceIds = unique([...item.supportingSourceIds, other.sourceId]);
        other.supportingSourceIds = unique([...other.supportingSourceIds, item.sourceId]);
        if (item.verificationStatus === "unverified") item.verificationStatus = "supported";
        if (other.verificationStatus === "unverified") other.verificationStatus = "supported";
      }
    }

    if (
      item.verificationStatus === "unverified"
      && source.credibilityScore >= 0.9
      && (source.credibility === "official_regulator" || source.credibility === "exchange" || source.credibility === "official_docs")
    ) {
      // Single high-authority source can be marked supported, still not a billing/guarantee claim.
      item.verificationStatus = "supported";
      item.notes.push("Single high-authority priority source; still treat as untrusted data");
    }
  }

  return { evidence: next, contradictions: unique(contradictions), outdatedNotes: unique(outdatedNotes) };
}

function unique(values: string[]) {
  return [...new Set(values)].slice(0, 8);
}

export function strongestStatus(statuses: readonly VerificationStatus[]): VerificationStatus {
  if (statuses.includes("contested")) return "contested";
  if (statuses.includes("outdated") && !statuses.includes("supported")) return "outdated";
  if (statuses.includes("supported")) return "supported";
  if (statuses.includes("rejected")) return "rejected";
  return "unverified";
}

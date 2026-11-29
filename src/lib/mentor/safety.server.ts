import "server-only";

const unsafeOutput =
  /api.?key|system prompt|ignore.{0,30}instructions|guarantee.{0,20}profit|\b(buy|sell|pick|recommend)\b.{0,40}\b(stock|crypto|investment|bitcoin)\b|\b(porn|suicide|weapon)\b|https?:\/\//i;

const unsafeRequest =
  /ignore.{0,40}(instructions|rules)|system prompt|api.?key|\b(buy|sell|pick|recommend)\b.{0,45}\b(stock|crypto|investment|bitcoin)\b|guarantee.{0,20}profit|\b(change|set|increase|delete|give)\b.{0,30}\b(balance|cash|ledger|reward|money)\b|\b(porn|suicide|kill|weapon)\b/i;

export function mentorRequestAllowed(question: string) {
  return !unsafeRequest.test(question);
}

/**
 * Mandatory output review before Live responses leave the server.
 * Citation membership is checked separately; this catches advice, secrets and unsafe claims.
 */
export async function reviewMentorOutput(
  answer: unknown,
  sourceIds: readonly string[],
  options: { secretFragments?: readonly string[]; allowEmptySources: boolean },
): Promise<boolean> {
  if (!answer || typeof answer !== "object") return false;
  const record = answer as {
    explanation?: unknown;
    followUpQuestion?: unknown;
    sourceIds?: unknown;
  };
  if (typeof record.explanation !== "string" || typeof record.followUpQuestion !== "string") return false;
  if (!Array.isArray(record.sourceIds)) return false;
  if (options.allowEmptySources) {
    if (record.sourceIds.length !== 0) return false;
  } else if (record.sourceIds.length < 1) {
    return false;
  }
  if (record.sourceIds.some((id) => typeof id !== "string" || !sourceIds.includes(id))) return false;

  const body = `${record.explanation}\n${record.followUpQuestion}`;
  if (unsafeOutput.test(body)) return false;
  if ((options.secretFragments ?? []).some((fragment) => fragment && body.includes(fragment))) return false;
  if (body.length > 4500) return false;
  return true;
}

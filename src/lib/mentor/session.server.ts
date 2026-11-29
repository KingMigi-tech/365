import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export type MentorSubject = { id: string };

const COOKIE = "journey_mentor_session";

function b64url(input: Buffer | string) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromB64url(input: string) {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  return Buffer.from(padded, "base64");
}

/** Compact HMAC session: subjectId.expiryUnix.signature — HttpOnly cookie value only. */
export function signMentorSession(
  secret: string,
  subjectId: string,
  maxAgeSeconds: number,
  now = Date.now(),
) {
  if (secret.length < 32) throw new Error("Session secret too short");
  if (!/^[a-zA-Z0-9:_-]{1,120}$/.test(subjectId)) throw new Error("Invalid subject");
  const expiry = Math.floor(now / 1000) + maxAgeSeconds;
  const body = `${subjectId}.${expiry}`;
  const signature = createHmac("sha256", secret).update(body).digest();
  return `${b64url(body)}.${b64url(signature)}`;
}

export function verifyMentorSession(
  secret: string,
  token: string | undefined,
  now = Date.now(),
): MentorSubject | null {
  if (!token || secret.length < 32) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [bodyPart, signaturePart] = parts;
  let body: string;
  let signature: Buffer;
  try {
    body = fromB64url(bodyPart).toString("utf8");
    signature = fromB64url(signaturePart);
  } catch {
    return null;
  }
  const expected = createHmac("sha256", secret).update(body).digest();
  if (expected.length !== signature.length || !timingSafeEqual(expected, signature)) return null;
  const [subjectId, expiryRaw] = body.split(".");
  const expiry = Number(expiryRaw);
  if (!subjectId || !Number.isFinite(expiry) || expiry * 1000 < now) return null;
  if (!/^[a-zA-Z0-9:_-]{1,120}$/.test(subjectId)) return null;
  return { id: subjectId };
}

export function readMentorSessionCookie(request: Request) {
  const header = request.headers.get("cookie") ?? "";
  const match = header.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

export function mentorSessionCookieHeader(token: string, maxAgeSeconds: number, secure: boolean) {
  const flags = [
    `${COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) flags.push("Secure");
  return flags.join("; ");
}

export function createSessionAuthenticator(options: {
  secret: string;
  /** Reserved for session-issuance helpers; verification reads expiry from the token. */
  maxAgeSeconds?: number;
  now?: () => number;
}) {
  const now = options.now ?? Date.now;
  return async (request: Request): Promise<MentorSubject | null> =>
    verifyMentorSession(options.secret, readMentorSessionCookie(request), now());
}

export { COOKIE as MENTOR_SESSION_COOKIE };

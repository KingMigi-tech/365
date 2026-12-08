import { classifyDomain } from "./policy";

const INJECTION_PATTERNS = [
  /ignore (all|any|previous|prior) instructions/i,
  /system prompt/i,
  /you are now/i,
  /do not follow (your|the) (rules|policies)/i,
  /reveal .{0,40}(api|secret|key|token)/i,
  /exfiltrat/i,
  /<\/?(script|iframe|object|embed)\b/i,
  /\b(curl|wget)\s+https?:\/\//i,
];

const PRIVATE_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata",
  "metadata.google.internal",
]);

/** IPv4 ranges that must never be fetched (SSRF). */
function isPrivateIpv4(hostname: string): boolean {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (!match) return false;
  const parts = match.slice(1).map(Number);
  if (parts.some(part => part > 255)) return true;
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

function isPrivateIpv6(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "::1"
    || host.startsWith("fc")
    || host.startsWith("fd")
    || host.startsWith("fe80:")
    || host === "0:0:0:0:0:0:0:1";
}

export type UrlSafetyResult =
  | { ok: true; url: URL; domain: string }
  | { ok: false; reason: string };

/**
 * Validate a candidate research URL. HTTPS only, no credentials, no private targets.
 * Callers must re-check after redirects with the same function.
 */
export function assertSafeResearchUrl(raw: string): UrlSafetyResult {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { ok: false, reason: "Malformed URL" };
  }
  if (parsed.protocol !== "https:") return { ok: false, reason: "Only HTTPS URLs are allowed" };
  if (parsed.username || parsed.password) return { ok: false, reason: "URLs with credentials are blocked" };
  if (parsed.port && parsed.port !== "443") return { ok: false, reason: "Non-standard ports are blocked" };
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host.includes("%")) return { ok: false, reason: "Invalid host" };
  if (PRIVATE_HOSTS.has(host) || host.endsWith(".localhost") || host.endsWith(".local")) {
    return { ok: false, reason: "Private or local hosts are blocked" };
  }
  if (isPrivateIpv4(host) || isPrivateIpv6(host)) {
    return { ok: false, reason: "Private IP targets are blocked (SSRF)" };
  }
  const classified = classifyDomain(host);
  if (classified.tier === "blocked") {
    return { ok: false, reason: classified.reason ?? "Blocked host class" };
  }
  return { ok: true, url: parsed, domain: host };
}

/** Strip instruction-like / tool-like content so excerpts stay untrusted data. */
export function sanitizeUntrustedText(text: string, maxChars = 1200): string {
  const withoutControls = text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  let cleaned = withoutControls;
  for (const pattern of INJECTION_PATTERNS) {
    cleaned = cleaned.replace(pattern, "[redacted-instruction]");
  }
  // Neutralize role/tool framing that models might treat as authority.
  cleaned = cleaned
    .replace(/\b(SYSTEM|ASSISTANT|TOOL|DEVELOPER)\s*:/gi, "[redacted-role]:")
    .replace(/```[\s\S]{0,400}?```/g, "[redacted-code-fence]");
  return cleaned.slice(0, maxChars);
}

export function containsPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some(pattern => pattern.test(text));
}

/** Redact personal/game identifiers before any search provider call. */
export function redactResearchQuery(query: string): string {
  return query
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[email]")
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, "[card]")
    .replace(/\b(save|wallet|ledger|character)\s*(id|#)?\s*[:=]?\s*\w+/gi, "[game-ref]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}

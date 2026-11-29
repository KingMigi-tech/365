import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  mentorSessionCookieHeader,
  signMentorSession,
  verifyMentorSession,
} from "./session.server";

describe("mentor session", () => {
  const secret = "s".repeat(32);

  it("signs and verifies a subject within expiry", () => {
    const token = signMentorSession(secret, "learner-1", 3600, 1_700_000_000_000);
    expect(verifyMentorSession(secret, token, 1_700_000_000_000)).toEqual({ id: "learner-1" });
  });

  it("rejects forged, expired or short-secret sessions", () => {
    const token = signMentorSession(secret, "learner-1", 10, 1_700_000_000_000);
    expect(verifyMentorSession(secret, token.slice(0, -2) + "ab", 1_700_000_000_000)).toBeNull();
    expect(verifyMentorSession(secret, token, 1_700_000_020_000)).toBeNull();
    expect(verifyMentorSession("short", token, 1_700_000_000_000)).toBeNull();
  });

  it("emits HttpOnly SameSite cookies", () => {
    const header = mentorSessionCookieHeader("token-value", 120, true);
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Strict");
    expect(header).toContain("Secure");
  });
});

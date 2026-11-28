import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { activeTrackIds, animationAssets, buildAnimationTracks } from "./animation-tracks";

describe("animation track registry", () => {
  it("activates only blink, environment and fallback — never missing anatomy tracks", () => {
    const tracks = buildAnimationTracks();
    expect(activeTrackIds(tracks).sort()).toEqual(["blink", "environment", "fallback"].sort());
    expect(tracks.find((t) => t.id === "breathing")?.active).toBe(false);
    expect(tracks.find((t) => t.id === "gaze")?.active).toBe(false);
    expect(tracks.find((t) => t.id === "head")?.active).toBe(false);
    expect(tracks.find((t) => t.id === "expression")?.active).toBe(false);
    expect(tracks.find((t) => t.id === "character")?.active).toBe(false);
    expect(tracks.find((t) => t.id === "foreground")?.active).toBe(false);
    expect(tracks.find((t) => t.id === "foreground")?.frames[0]?.status).toBe("provisional");
  });

  it("keeps available blink extracts on disk and rejects the non-alpha seated attempt", () => {
    const blink = animationAssets.filter((a) => a.track === "blink");
    expect(blink).toHaveLength(3);
    for (const frame of blink) {
      expect(frame.status).toBe("available");
      expect(frame.path).toBeTruthy();
      expect(existsSync(path.join(process.cwd(), "public", frame.path!.replace(/^\//, "")))).toBe(true);
      expect(frame.path).toMatch(/^\/journey-art\/staging\/episode01\/animation\/blink-/);
    }
    const seated = animationAssets.find((a) => a.id === "character.seated.matte");
    expect(seated?.status).toBe("rejected");
  });

  it("lists every required missing drawing id for artist handoff", () => {
    const missing = animationAssets.filter((a) => a.status === "missing").map((a) => a.id).sort();
    expect(missing).toEqual([
      "breath.exhale", "breath.inhale", "breath.rest",
      "expression.worried",
      "gaze.01", "gaze.02", "gaze.03", "gaze.04", "gaze.05",
      "head.01", "head.02", "head.03", "head.04", "head.05",
    ]);
  });
});

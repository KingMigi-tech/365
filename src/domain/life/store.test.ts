/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clearWorldState,
  exportWorldJson,
  importWorldJson,
  parseWorldBackupJson,
  resetWorldCache,
  startWorld,
} from "./store";

describe("world backup", () => {
  beforeEach(() => {
    localStorage.clear();
    resetWorldCache();
  });
  afterEach(() => {
    localStorage.clear();
    resetWorldCache();
  });

  it("round-trips export/import without changing cash", () => {
    startWorld({ scenarioId: "ten_dollar_start", seed: 42, displayName: "Sam" });
    const json = exportWorldJson();
    clearWorldState();
    const restored = importWorldJson(json, { overwrite: true });
    expect(restored.player.displayName).toBe("Sam");
    expect(restored.cashMinor).toBe(1_000);
    expect(restored.world.seed).toBe(42);
  });

  it("rejects corrupt JSON", () => {
    expect(parseWorldBackupJson("{nope").ok).toBe(false);
  });

  it("rejects wrong shape", () => {
    expect(parseWorldBackupJson(JSON.stringify({ version: 2 })).ok).toBe(false);
  });
});

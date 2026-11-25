/** @vitest-environment jsdom */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readWorldState, resetWorldCache, startWorld, updateWorldState, exportWorldJson, importWorldJson } from "../store";
import { advanceEpisode, episodePosition } from "./ep01";

beforeEach(() => { localStorage.clear(); resetWorldCache(); });
afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); resetWorldCache(); });

it("keeps the last saved scene in memory when storage is full", () => {
  const before = startWorld({ scenarioId: "connected_lives", seed: 45 });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Storage is full", "QuotaExceededError"); });
  expect(() => updateWorldState(advanceEpisode)).toThrow(/Storage is full/);
  expect(readWorldState()).toBe(before);
  resetWorldCache();
  expect(episodePosition(readWorldState()!).lineIndex).toBe(0);
});

it("restores the line and keeps Academy and Market Lab storage separate", () => {
  localStorage.setItem("miguel365.v1", "academy-sentinel");
  localStorage.setItem("miguel365.marketlab.v1", "lab-sentinel");
  startWorld({ scenarioId: "connected_lives", seed: 45 });
  updateWorldState(advanceEpisode);
  const backup = exportWorldJson();
  updateWorldState(advanceEpisode);
  importWorldJson(backup, { overwrite: true });
  resetWorldCache();
  expect(episodePosition(readWorldState()!).lineIndex).toBe(1);
  expect(localStorage.getItem("miguel365.v1")).toBe("academy-sentinel");
  expect(localStorage.getItem("miguel365.marketlab.v1")).toBe("lab-sentinel");
});

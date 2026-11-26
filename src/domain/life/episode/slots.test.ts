/** @vitest-environment jsdom */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readWorldState, resetWorldCache, startWorld, switchWorldScenario, updateWorldState, worldSlotKey } from "../store";
import { WORLD_STORE_KEY } from "../types";
import { advanceEpisode, chooseEpisode, episodePosition } from "./ep01";

beforeEach(() => { localStorage.clear(); resetWorldCache(); });
afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); resetWorldCache(); });

it("keeps all three lives, episode consequences and dialogue across switches and refresh", () => {
  localStorage.setItem("miguel365.v1", "academy");
  localStorage.setItem("miguel365.marketlab.v1", "lab");
  const professional = startWorld({ scenarioId: "new_professional", seed: 42 });
  switchWorldScenario("connected_lives");
  updateWorldState(s => advanceEpisode(s, true));
  updateWorldState(s => chooseEpisode(s, "a01_keep_phone", s.narrative.nodeId!));
  updateWorldState(advanceEpisode);
  const episode = readWorldState()!;
  expect(episode.cashMinor).toBe(8500);
  const ten = switchWorldScenario("ten_dollar_start");
  expect(switchWorldScenario("new_professional")).toEqual(professional);
  resetWorldCache();
  expect(switchWorldScenario("connected_lives")).toEqual(episode);
  expect(episodePosition(readWorldState()!).lineIndex).toBe(1);
  expect(switchWorldScenario("ten_dollar_start")).toEqual(ten);
  expect(localStorage.getItem("miguel365.v1")).toBe("academy");
  expect(localStorage.getItem("miguel365.marketlab.v1")).toBe("lab");
});

it.each([1, 2])("does not change the active life if switch write %i fails", (failure) => {
  const before = startWorld({ scenarioId: "new_professional", seed: 42 });
  const raw = localStorage.getItem(WORLD_STORE_KEY);
  const original = Storage.prototype.setItem;
  let calls = 0;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
    if (++calls === failure) throw new Error("Storage full");
    original.call(this, key, value);
  });
  expect(() => switchWorldScenario("connected_lives")).toThrow("Storage full");
  expect(readWorldState()).toEqual(before);
  expect(localStorage.getItem(WORLD_STORE_KEY)).toBe(raw);
});

it("does not replace corrupt active or archived saves", () => {
  localStorage.setItem(WORLD_STORE_KEY, "broken");
  expect(() => switchWorldScenario("connected_lives")).toThrow(/recovery/);
  expect(localStorage.getItem(WORLD_STORE_KEY)).toBe("broken");
  startWorld({ scenarioId: "new_professional", seed: 42 });
  localStorage.setItem(worldSlotKey("connected_lives"), "broken archive");
  expect(() => switchWorldScenario("connected_lives")).toThrow(/recovery/);
  expect(readWorldState()!.world.scenarioId).toBe("new_professional");
});

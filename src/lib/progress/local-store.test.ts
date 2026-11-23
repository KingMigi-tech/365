/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createDefaultStore,
  exportStoreJson,
  importStoreJson,
  readStore,
  resetStoreCache,
  writeStore,
} from "./local-store";
import { STORE_KEY } from "./types";
import { createInitialDayProgress, saveReflection } from "./unlock";

describe("local store persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    resetStoreCache();
  });

  afterEach(() => {
    localStorage.clear();
    resetStoreCache();
  });

  it("restores completed day progress after cache reset (reload simulation)", () => {
    let store = createDefaultStore();
    let day1 = createInitialDayProgress(1);
    day1 = {
      ...day1,
      status: "completed",
      practiceCompleted: true,
      quizPassed: true,
      quizScore: 3,
      reflectionSaved: true,
      reflectionText: "A stock is ownership in a company.",
      completedAt: "2026-11-22T12:00:00.000Z",
      completedTeachSteps: ["d1-t1", "d1-t2", "d1-t3"],
    };
    store = {
      ...store,
      dayProgress: { "1": day1, "2": { ...createInitialDayProgress(2), status: "available" } },
      xp: 40,
    };
    writeStore(store);
    resetStoreCache();
    const restored = readStore();
    expect(restored.dayProgress["1"]?.status).toBe("completed");
    expect(restored.dayProgress["1"]?.reflectionSaved).toBe(true);
    expect(restored.dayProgress["2"]?.status).toBe("available");
    expect(restored.xp).toBe(40);
    expect(localStorage.getItem(STORE_KEY)).toContain('"version":1');
  });

  it("export then import round-trips journals without silent discard", () => {
    const store = createDefaultStore();
    store.learningJournal.push({
      id: "j1",
      day: 1,
      createdAt: "2026-11-22T12:00:00.000Z",
      understood: "Ownership slice",
      confused: "Nothing major",
      helpedMost: "Worked example",
    });
    writeStore(store);
    const json = exportStoreJson();
    resetStoreCache();
    localStorage.removeItem(STORE_KEY);
    resetStoreCache();
    const imported = importStoreJson(json, { overwrite: true });
    expect(imported.learningJournal).toHaveLength(1);
    expect(imported.learningJournal[0].understood).toBe("Ownership slice");
  });

  it("refuses import overwrite when progress exists and overwrite is false", () => {
    writeStore(createDefaultStore());
    expect(() =>
      importStoreJson(JSON.stringify(createDefaultStore()), { overwrite: false }),
    ).toThrow(/Existing progress/);
  });

  it("does not mark incomplete reflection as completed", () => {
    let progress = createInitialDayProgress(1);
    progress = { ...progress, quizPassed: true };
    const short = saveReflection(progress, "too short");
    expect(short.reflectionSaved).toBe(false);
    expect(short.status).not.toBe("completed");
    const ok = saveReflection(progress, "Buyers and sellers must agree on a price.");
    expect(ok.reflectionSaved).toBe(true);
    expect(ok.status).toBe("completed");
  });
});

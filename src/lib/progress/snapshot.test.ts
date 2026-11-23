/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  __bindStorageListenerForTests,
  createDefaultStore,
  readStore,
  resetStoreCache,
  subscribeStore,
  writeStore,
} from "./local-store";
import { getServerSnapshot } from "./use-store";
import { STORE_KEY } from "./types";

describe("useSyncExternalStore snapshot stability", () => {
  beforeEach(() => {
    localStorage.clear();
    resetStoreCache();
  });

  afterEach(() => {
    localStorage.clear();
    resetStoreCache();
  });

  it("returns the same snapshot reference when nothing was written", () => {
    const a = readStore();
    const b = readStore();
    expect(a).toBe(b);
  });

  it("returns a new snapshot reference after writeStore", () => {
    const before = readStore();
    const next = { ...before, xp: before.xp + 1 };
    writeStore(next);
    const after = readStore();
    expect(after).not.toBe(before);
    expect(after.xp).toBe(before.xp + 1);
    expect(readStore()).toBe(after);
  });

  it("keeps getServerSnapshot referentially stable", () => {
    expect(getServerSnapshot()).toBe(getServerSnapshot());
  });

  it("notifies subscribers and refreshes cache on storage events from other tabs", () => {
    __bindStorageListenerForTests();
    const listener = vi.fn();
    const unsub = subscribeStore(listener);
    writeStore(createDefaultStore());
    listener.mockClear();

    const foreign = createDefaultStore();
    foreign.xp = 99;
    // Simulate other-tab write: storage event fires with newValue but this tab's
    // localStorage may already match — still invalidate via listener.
    localStorage.setItem(STORE_KEY, JSON.stringify(foreign));
    resetStoreCache();
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: STORE_KEY,
        newValue: JSON.stringify(foreign),
        storageArea: localStorage,
      }),
    );

    expect(listener).toHaveBeenCalled();
    expect(readStore().xp).toBe(99);
    unsub();
  });
});

/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDefaultStore, importStoreJson, readStore, resetStoreCache, writeStore } from "./local-store";
import { parseMiguelStoreJson } from "./schema";

describe("Zod backup validation", () => {
  beforeEach(() => {
    localStorage.clear();
    resetStoreCache();
  });
  afterEach(() => {
    localStorage.clear();
    resetStoreCache();
  });

  it("accepts a valid v1 store", () => {
    const store = createDefaultStore();
    const parsed = parseMiguelStoreJson(JSON.stringify(store));
    expect(parsed.ok).toBe(true);
  });

  it("rejects corrupt JSON and leaves existing progress untouched", () => {
    writeStore({ ...createDefaultStore(), xp: 42 });
    expect(() => importStoreJson("{not-json", { overwrite: true })).toThrow(/valid JSON|Corrupt/i);
    expect(readStore().xp).toBe(42);
  });

  it("rejects wrong version object", () => {
    const bad = { ...createDefaultStore(), version: 99 };
    const parsed = parseMiguelStoreJson(JSON.stringify(bad));
    expect(parsed.ok).toBe(false);
  });

  it("creates empty productFeedback for new guests (no Tester seeds)", () => {
    expect(createDefaultStore().productFeedback).toEqual([]);
  });
});

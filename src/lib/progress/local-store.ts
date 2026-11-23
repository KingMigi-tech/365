import {
  LEGACY_V3_KEY,
  STORE_KEY,
  type DayProgress,
  type GuestProfile,
  type MiguelStoreV1,
} from "./types";
import { parseMiguelStoreJson } from "./schema";
import { createInitialDayProgress } from "./unlock";

const listeners = new Set<() => void>();
let cachedStore: MiguelStoreV1 | null = null;
let storageListenerBound = false;

export function subscribeStore(listener: () => void) {
  listeners.add(listener);
  ensureStorageListener();
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((l) => l());
}

function ensureStorageListener() {
  if (!isBrowser() || storageListenerBound) return;
  storageListenerBound = true;
  window.addEventListener("storage", (event) => {
    if (event.key !== STORE_KEY) return;
    // Another tab wrote miguel365.v1 — drop cache and notify subscribers.
    cachedStore = null;
    // Warm cache from storage so getSnapshot is stable for this tick.
    void readStore();
    emit();
  });
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

/** Empty product feedback for new learners — seed findings live in docs / DISCOVERY_LOG. */
export function createDefaultStore(): MiguelStoreV1 {
  const now = new Date().toISOString();
  const timezone =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "UTC";
  const profile: GuestProfile = {
    id: uid("guest"),
    challengeStartDate: now.slice(0, 10),
    createdAt: now,
    timezone,
  };
  const dayProgress: Record<string, DayProgress> = {
    "1": createInitialDayProgress(1),
  };
  return {
    version: 1,
    profile,
    dayProgress,
    learningJournal: [],
    productFeedback: [],
    streak: { current: 0, longest: 0, lastActiveDate: null },
    xp: 0,
  };
}

export function isBrowser() {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function loadFromStorage(): MiguelStoreV1 {
  if (!isBrowser()) return createDefaultStore();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const fresh = createDefaultStore();
      localStorage.setItem(STORE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as MiguelStoreV1;
    if (parsed.version !== 1) return migrateUnknown(parsed);
    return normalizeStore(parsed);
  } catch {
    // Preserve raw backup key when possible; do not overwrite without recovery path.
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw && !localStorage.getItem(`${STORE_KEY}.corrupt`)) {
        localStorage.setItem(`${STORE_KEY}.corrupt`, raw);
      }
    } catch {
      /* ignore */
    }
    return createDefaultStore();
  }
}

function migrateUnknown(data: unknown): MiguelStoreV1 {
  const base = createDefaultStore();
  if (!data || typeof data !== "object") return base;
  return normalizeStore({ ...base, ...(data as Partial<MiguelStoreV1>), version: 1 });
}

function normalizeStore(store: MiguelStoreV1): MiguelStoreV1 {
  const dayProgress: MiguelStoreV1["dayProgress"] = {};
  for (const [key, value] of Object.entries(store.dayProgress ?? {})) {
    dayProgress[key] = {
      ...createInitialDayProgress(value.day ?? Number(key)),
      ...value,
      reflectionText: value.reflectionText ?? null,
      reflectionSaved: value.reflectionSaved ?? value.status === "completed",
      xpAwarded: value.xpAwarded ?? {},
    };
  }
  return { ...store, dayProgress };
}

/** Clear in-memory cache (tests / after external storage clears). */
export function resetStoreCache() {
  cachedStore = null;
}

/** Stable reference until the next write — required by useSyncExternalStore. */
export function readStore(): MiguelStoreV1 {
  if (isBrowser() && !localStorage.getItem(STORE_KEY)) {
    cachedStore = null;
  }
  if (!cachedStore) {
    cachedStore = loadFromStorage();
  }
  return cachedStore;
}

export function writeStore(store: MiguelStoreV1) {
  cachedStore = store;
  if (isBrowser()) {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  }
  emit();
}

export function updateStore(mutator: (store: MiguelStoreV1) => MiguelStoreV1): MiguelStoreV1 {
  const next = mutator(readStore());
  writeStore(next);
  return next;
}

export function exportStoreJson(): string {
  return JSON.stringify(readStore(), null, 2);
}

export function importStoreJson(json: string, { overwrite }: { overwrite: boolean }) {
  const parsed = parseMiguelStoreJson(json);
  if (!parsed.ok) throw new Error(parsed.error);
  if (!overwrite && isBrowser() && localStorage.getItem(STORE_KEY)) {
    throw new Error("Existing progress found. Confirm overwrite to continue.");
  }
  writeStore(normalizeStore(parsed.store));
  return readStore();
}

export function peekLegacyV3(): unknown | null {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(LEGACY_V3_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

export function importLegacyV3(overwrite: boolean): MiguelStoreV1 {
  const legacy = peekLegacyV3();
  if (!legacy) throw new Error("No miguel365_beginner_v3 data found");
  const store = createDefaultStore();
  const obj = legacy as Record<string, unknown>;
  const completed =
    (obj.completedDays as number[] | undefined) ??
    (obj.completed as number[] | undefined) ??
    [];
  for (const day of completed) {
    if (typeof day !== "number" || day < 1 || day > 365) continue;
    store.dayProgress[String(day)] = {
      ...createInitialDayProgress(day),
      status: "completed",
      practiceCompleted: true,
      quizPassed: true,
      quizScore: 0,
      reflectionSaved: true,
      reflectionText: "Imported from legacy backup",
      completedAt: new Date().toISOString(),
      completedTeachSteps: [],
      xpAwarded: {},
    };
  }
  const max = completed.filter((d) => typeof d === "number").sort((a, b) => b - a)[0];
  if (max && max < 365) {
    store.dayProgress[String(max + 1)] = createInitialDayProgress(max + 1);
    store.dayProgress[String(max + 1)].status = "available";
  }
  if (!overwrite && isBrowser() && localStorage.getItem(STORE_KEY)) {
    throw new Error("Existing progress found. Confirm overwrite to import legacy data.");
  }
  writeStore(store);
  return store;
}

/** Test helper: bind storage listener without waiting for a subscriber. */
export function __bindStorageListenerForTests() {
  ensureStorageListener();
}

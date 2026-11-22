import {
  LEGACY_V3_KEY,
  STORE_KEY,
  type DayProgress,
  type GuestProfile,
  type MiguelStoreV1,
} from "./types";
import { createInitialDayProgress } from "./unlock";

const listeners = new Set<() => void>();

export function subscribeStore(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((l) => l());
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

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
    productFeedback: [
      {
        id: "seed_d001",
        findingCode: "D-001",
        day: 2,
        createdAt: now,
        source: "Tester #001",
        observedFriction: "Dense regulatory ETF article felt boring",
        impact: "Early drop-off",
        proposedSolution: "Short visual lessons with everyday examples and practice",
        priority: "high",
        status: "Ready to test",
      },
      {
        id: "seed_d002",
        findingCode: "D-002",
        day: 4,
        createdAt: now,
        source: "Tester #001",
        observedFriction: "Asked to analyse a chart before learning axes",
        impact: "Confusion",
        proposedSolution: "Teach axes → line → candles before external tools",
        priority: "high",
        status: "Tested",
      },
      {
        id: "seed_d003",
        findingCode: "D-003",
        day: null,
        createdAt: now,
        source: "Tester #001",
        observedFriction: "Switching websites for lesson vs practice",
        impact: "Context switching",
        proposedSolution: "Unified lesson + practice + quiz + journal flow",
        priority: "high",
        status: "Ready to test",
      },
      {
        id: "seed_d004",
        findingCode: "D-004",
        day: null,
        createdAt: now,
        source: "Tester #001",
        observedFriction: "Roadmap churn / false live updates",
        impact: "Trust",
        proposedSolution: "Separate discovery log; verify deploy before claiming live",
        priority: "medium",
        status: "Logged",
      },
    ],
    streak: { current: 0, longest: 0, lastActiveDate: null },
    xp: 0,
  };
}

export function isBrowser() {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

export function readStore(): MiguelStoreV1 {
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
    return parsed;
  } catch {
    return createDefaultStore();
  }
}

function migrateUnknown(data: unknown): MiguelStoreV1 {
  const base = createDefaultStore();
  if (!data || typeof data !== "object") return base;
  return { ...base, ...(data as Partial<MiguelStoreV1>), version: 1 };
}

export function writeStore(store: MiguelStoreV1) {
  if (!isBrowser()) return;
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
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
  const incoming = JSON.parse(json) as MiguelStoreV1;
  if (incoming.version !== 1) throw new Error("Unsupported backup version");
  if (!overwrite && isBrowser() && localStorage.getItem(STORE_KEY)) {
    throw new Error("Existing progress found. Confirm overwrite to continue.");
  }
  writeStore(incoming);
  return incoming;
}

/** Preview + map legacy miguel365_beginner_v3 checkbox style backups when present. */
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
      completedAt: new Date().toISOString(),
      completedTeachSteps: [],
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

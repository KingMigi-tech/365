import { createInitialLabState } from "./engine";
import type { MarketLabState, ScenarioMeta } from "./types";
import { ENGINE_VERSION } from "./types";
import { DEFAULT_SCENARIO } from "./fixtures";

export const LAB_STORE_KEY = "miguel365.marketlab.v1";

let cached: MarketLabState | null = null;
const listeners = new Set<() => void>();

function isBrowser() {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function emit() {
  listeners.forEach((l) => l());
}

export function subscribeLabStore(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function resetLabCache() {
  cached = null;
}

export function readLabState(): MarketLabState {
  if (!cached) {
    cached = load();
  }
  return cached;
}

function load(): MarketLabState {
  if (!isBrowser()) return createInitialLabState();
  try {
    const raw = localStorage.getItem(LAB_STORE_KEY);
    if (!raw) {
      const fresh = createInitialLabState();
      localStorage.setItem(LAB_STORE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as MarketLabState;
    if (parsed.version !== 1 || !parsed.meta?.seed) {
      return createInitialLabState();
    }
    // Engine bump: rebuild path for same seed; keep skills, reset scenario progress.
    if (parsed.meta.engineVersion !== ENGINE_VERSION) {
      const upgraded = createInitialLabState({
        ...parsed.meta,
        engineVersion: ENGINE_VERSION,
      });
      upgraded.skills = parsed.skills;
      localStorage.setItem(LAB_STORE_KEY, JSON.stringify(upgraded));
      return upgraded;
    }
    return parsed;
  } catch {
    return createInitialLabState();
  }
}

export function writeLabState(state: MarketLabState) {
  cached = state;
  if (isBrowser()) {
    localStorage.setItem(LAB_STORE_KEY, JSON.stringify(state));
  }
  emit();
}

export function updateLabState(mutator: (s: MarketLabState) => MarketLabState) {
  const next = mutator(readLabState());
  writeLabState(next);
  return next;
}

export function startNewScenario(meta?: Partial<ScenarioMeta>) {
  const seed = meta?.seed ?? (Math.floor(Math.random() * 1_000_000) + 1);
  const state = createInitialLabState({
    ...DEFAULT_SCENARIO,
    ...meta,
    seed,
  });
  writeLabState(state);
  return state;
}

export function exportLabJson() {
  return JSON.stringify(readLabState(), null, 2);
}

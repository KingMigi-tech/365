import { createInitialLifeState } from "./scenarios";
import { withActiveEvent } from "./engine";
import type { LifeState, ScenarioId } from "./types";
import { LIFE_ENGINE_VERSION, WORLD_STORE_KEY } from "./types";

let cached: LifeState | null = null;
const listeners = new Set<() => void>();

function isBrowser() {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function emit() {
  listeners.forEach((l) => l());
}

export function subscribeWorldStore(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function resetWorldCache() {
  cached = null;
}

function load(): LifeState | null {
  if (!isBrowser()) return null;
  try {
    const raw = localStorage.getItem(WORLD_STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LifeState;
    if (parsed.version !== 1 || !parsed.world?.seed) return null;
    if (parsed.world.engineVersion !== LIFE_ENGINE_VERSION) {
      // Keep scenario + seed + name; rebuild opening state (skills reset for engine bump).
      return withActiveEvent(
        createInitialLifeState({
          scenarioId: parsed.world.scenarioId,
          seed: parsed.world.seed,
          displayName: parsed.player.displayName,
        }),
      );
    }
    return withActiveEvent(parsed);
  } catch {
    return null;
  }
}

export function readWorldState(): LifeState | null {
  if (!cached) cached = load();
  return cached;
}

export function writeWorldState(state: LifeState) {
  cached = state;
  if (isBrowser()) {
    localStorage.setItem(WORLD_STORE_KEY, JSON.stringify(state));
  }
  emit();
}

export function clearWorldState() {
  cached = null;
  if (isBrowser()) localStorage.removeItem(WORLD_STORE_KEY);
  emit();
}

export function startWorld(args: {
  scenarioId: ScenarioId;
  seed?: number;
  displayName?: string;
}) {
  const seed = args.seed ?? Math.floor(Math.random() * 1_000_000) + 1;
  const state = withActiveEvent(
    createInitialLifeState({
      scenarioId: args.scenarioId,
      seed,
      displayName: args.displayName,
    }),
  );
  writeWorldState(state);
  return state;
}

export function updateWorldState(mutator: (s: LifeState) => LifeState) {
  const cur = readWorldState();
  if (!cur) throw new Error("No world in progress. Start a scenario first.");
  const next = mutator(cur);
  writeWorldState(next);
  return next;
}

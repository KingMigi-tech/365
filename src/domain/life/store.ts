import { createInitialLifeState } from "./scenarios";
import { withActiveEvent } from "./engine";
import { migrateLifeState } from "./migrate";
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
    if (!parsed.world?.seed) return null;
    if (
      parsed.world.engineVersion !== LIFE_ENGINE_VERSION &&
      parsed.version === 2 &&
      parsed.world.scenarioId === "connected_lives" &&
      (parsed.player?.completedStories?.length ?? 0) > 0
    ) {
      // Soft migrate narrative saves when possible.
      const migrated = migrateLifeState(parsed);
      return migrated ? withActiveEvent(migrated) : null;
    }
    if (parsed.world.engineVersion !== LIFE_ENGINE_VERSION && parsed.version !== 2) {
      return withActiveEvent(
        createInitialLifeState({
          scenarioId: parsed.world.scenarioId,
          seed: parsed.world.seed,
          displayName: parsed.player.displayName,
        }),
      );
    }
    const migrated = migrateLifeState(parsed);
    return migrated ? withActiveEvent(migrated) : null;
  } catch {
    return null;
  }
}

export function readWorldState(): LifeState | null {
  if (!cached) cached = load();
  return cached;
}

export function writeWorldState(state: LifeState) {
  if (isBrowser()) {
    localStorage.setItem(WORLD_STORE_KEY, JSON.stringify(state));
  }
  // Failed persistence must not advance the in-memory story.
  cached = state;
  emit();
}

export function clearWorldState() {
  const scenario = readWorldState()?.world.scenarioId;
  if (isBrowser() && scenario) localStorage.removeItem(worldSlotKey(scenario));
  cached = null;
  if (isBrowser()) localStorage.removeItem(WORLD_STORE_KEY);
  emit();
}

export function worldSlotKey(scenarioId: ScenarioId) {
  return `${WORLD_STORE_KEY}.slot.${scenarioId}`;
}

/** Archive before switching: a failed write leaves the active save recoverable. */
export function switchWorldScenario(scenarioId: ScenarioId, options: { displayName?: string; seed?: number } = {}) {
  if (!isBrowser()) throw new Error("Open your saved lives in a browser.");
  const raw = localStorage.getItem(WORLD_STORE_KEY);
  const current = raw ? parseWorldBackupJson(raw) : null;
  if (current && !current.ok) throw new Error("Your current save needs recovery in Settings before switching lives.");
  if (current?.ok && current.life.world.scenarioId === scenarioId) {
    cached = current.life;
    emit();
    return current.life;
  }
  const targetRaw = localStorage.getItem(worldSlotKey(scenarioId));
  const target = targetRaw ? parseWorldBackupJson(targetRaw) : null;
  if (target && (!target.ok || target.life.world.scenarioId !== scenarioId)) {
    throw new Error("This saved life needs recovery. It has not been replaced.");
  }
  const next = target?.ok ? target.life : withActiveEvent(createInitialLifeState({
    scenarioId, seed: options.seed ?? Math.floor(Math.random() * 1_000_000) + 1, displayName: options.displayName,
  }));
  if (current?.ok) localStorage.setItem(worldSlotKey(current.life.world.scenarioId), raw!);
  writeWorldState(next);
  return next;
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

export type WorldBackupEnvelope = {
  format: "miguel365.world.backup";
  formatVersion: 1;
  exportedAt: string;
  life: LifeState;
};

export function exportWorldJson(state?: LifeState | null): string {
  const life = state ?? readWorldState();
  if (!life) throw new Error("No world to export.");
  const envelope: WorldBackupEnvelope = {
    format: "miguel365.world.backup",
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    life,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseWorldBackupJson(json: string): { ok: true; life: LifeState } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: "Corrupt backup: not valid JSON." };
  }
  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "Corrupt backup: expected an object." };
  }
  const obj = parsed as Record<string, unknown>;
  // Accept raw LifeState or envelope
  const lifeCandidate =
    obj.format === "miguel365.world.backup" && obj.life && typeof obj.life === "object"
      ? (obj.life as LifeState)
      : (obj as unknown as LifeState);
  if (!lifeCandidate.world?.seed || !Array.isArray(lifeCandidate.ledger)) {
    return { ok: false, error: "Corrupt backup: missing world/ledger." };
  }
  if (!Number.isInteger(lifeCandidate.cashMinor) || !Number.isInteger(lifeCandidate.savingsMinor)) {
    return { ok: false, error: "Corrupt backup: cash must be integer minor units." };
  }
  const migrated = migrateLifeState(lifeCandidate);
  if (!migrated) return { ok: false, error: "Corrupt backup: could not migrate life state." };
  return { ok: true, life: withActiveEvent(migrated) };
}

export function importWorldJson(json: string, { overwrite }: { overwrite: boolean }) {
  const parsed = parseWorldBackupJson(json);
  if (!parsed.ok) throw new Error(parsed.error);
  if (!overwrite && readWorldState()) {
    throw new Error("Existing world found. Confirm overwrite to continue.");
  }
  writeWorldState(parsed.life);
  return parsed.life;
}

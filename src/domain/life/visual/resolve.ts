import { meetsEligibility } from "../narrative/eligibility";
import type { LifeState } from "../types";
import { A01_EVENING_BY_PATH, A02_WORKDOOR_BY_TRANSIT, SCENE_BINDINGS } from "./catalogue";
import type { LayerId, ResolvedScene, SceneBinding } from "./types";

function pickBinding(state: LifeState): SceneBinding | null {
  const storyId = state.narrative.activeStoryId;
  const nodeId = state.narrative.nodeId;
  if (!storyId || !nodeId) return null;

  const flags = state.player.storyFlags;

  if (storyId === "A01" && nodeId === "a01_evening" && typeof flags.a01_path === "string") {
    const preferred = SCENE_BINDINGS.find((b) => b.id === A01_EVENING_BY_PATH[flags.a01_path as string]);
    if (preferred) return preferred;
  }

  if (storyId === "A02" && nodeId === "a02_workdoor" && typeof flags.a02_transit === "string") {
    const preferred = SCENE_BINDINGS.find(
      (b) => b.id === A02_WORKDOOR_BY_TRANSIT[flags.a02_transit as string],
    );
    if (preferred) return preferred;
  }

  const candidates = SCENE_BINDINGS.filter(
    (b) => b.storyId === storyId && (b.nodeId === nodeId || b.nodeId === "*"),
  );
  if (!candidates.length) return null;
  return [...candidates].sort((a, b) => b.priority - a.priority)[0] ?? null;
}

function resolveLayers(state: LifeState, binding: SceneBinding): LayerId[] {
  const active: LayerId[] = [];
  for (const layer of binding.layers) {
    if (!meetsEligibility(state, layer.require)) continue;
    active.push(layer.layerId);
  }
  return active;
}

/**
 * Pure visual resolver. Does not mutate money, ledger, or narrative.
 * Returns null when no approved binding exists for the active node.
 */
export function resolveScene(state: LifeState): ResolvedScene | null {
  const binding = pickBinding(state);
  if (!binding) return null;

  const storyId = state.narrative.activeStoryId!;
  const nodeId = state.narrative.nodeId!;
  const flags = state.player.storyFlags;

  return {
    bindingId: binding.id,
    storyId,
    nodeId,
    locationId: binding.locationId,
    characterId: binding.characterId,
    expression: binding.expression,
    activeLayers: resolveLayers(state, binding),
    caption: binding.caption,
    matchedFromFlags: { ...flags },
    imageSrc: binding.imageSrc,
  };
}

export function listCatalogueStoryIds(): string[] {
  return [...new Set(SCENE_BINDINGS.map((b) => b.storyId))];
}

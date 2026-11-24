import type { LifeState } from "../types";
import type { StoryEligibility } from "../narrative/schema";

/** Fixed modular character — identity never changes across stories. */
export type CharacterKitId = "player_default";

export type CharacterExpression = "neutral" | "worried" | "relieved" | "tired";

export type LocationId = "room_share_evening" | "bus_turnstile_morning";

/** Discrete approved prop layers (on/off), never regenerated at runtime. */
export type LayerId =
  | "base_room"
  | "rent_note"
  | "phone_dead"
  | "phone_alive"
  | "kitchen_empty"
  | "kitchen_stocked"
  | "radio_present"
  | "radio_gone"
  | "base_turnstile"
  | "fare_gate_closed"
  | "fare_gate_open"
  | "bus_waiting"
  | "walk_path"
  | "parcel_stack"
  | "sort_crate"
  | "character";

export type VisualCondition = StoryEligibility;

export type SceneBinding = {
  id: string;
  storyId: string;
  /** Narrative node id, or `*` for any node in the story. */
  nodeId: string | "*";
  locationId: LocationId;
  characterId: CharacterKitId;
  expression: CharacterExpression;
  /** Ordered back→front. Conditions gate optional layers. */
  layers: Array<{
    layerId: LayerId;
    require?: VisualCondition;
  }>;
  caption: string;
  /** Priority when multiple bindings match (higher wins). */
  priority: number;
  /**
   * Optional approved illustrated plate (public URL).
   * When set, UI prefers cinematic frame over legacy geometric SVG.
   */
  imageSrc?: string;
};

export type ResolvedScene = {
  bindingId: string;
  storyId: string;
  nodeId: string;
  locationId: LocationId;
  characterId: CharacterKitId;
  expression: CharacterExpression;
  activeLayers: LayerId[];
  caption: string;
  /** Provenance for QA — which flags drove the pick. */
  matchedFromFlags: Record<string, boolean | number | string>;
  imageSrc?: string;
};

export type VisualResolveInput = Pick<LifeState, "narrative" | "player">;

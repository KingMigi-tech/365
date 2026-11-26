import type { SceneBinding } from "./types";

/**
 * Approved scene bindings — prototype capped at **2 stories** (A01, A02).
 * Add entries only after art review; never invent layers at playtime.
 */
export const SCENE_BINDINGS: SceneBinding[] = [
  // ——— A01 ———
  {
    id: "A01.open.baseline",
    storyId: "A01",
    nodeId: "a01_open",
    locationId: "room_share_evening",
    characterId: "player_default",
    expression: "worried",
    priority: 10,
    caption:
      "The room share is due soon. Stress lives in the room — the balance lives in the UI.",
    imageSrc: "/journey-art/scenes/a01-room-rent-worry.jpg",
    layers: [
      { layerId: "base_room" },
      { layerId: "kitchen_empty" },
      { layerId: "rent_note" },
      { layerId: "phone_dead" },
      { layerId: "radio_present" },
      { layerId: "character" },
    ],
  },
  {
    id: "A01.evening.phone",
    storyId: "A01",
    nodeId: "a01_evening",
    locationId: "room_share_evening",
    characterId: "player_default",
    expression: "relieved",
    priority: 20,
    caption: "Same room — phone topped up; kitchen still bare.",
    imageSrc: "/journey-art/scenes/a01-evening-phone.jpg",
    layers: [
      { layerId: "base_room" },
      { layerId: "kitchen_empty" },
      { layerId: "rent_note" },
      { layerId: "phone_alive" },
      { layerId: "radio_present" },
      { layerId: "character" },
    ],
  },
  {
    id: "A01.evening.food",
    storyId: "A01",
    nodeId: "a01_evening",
    locationId: "room_share_evening",
    characterId: "player_default",
    expression: "relieved",
    priority: 20,
    caption: "Same room — staples on the counter; phone still dark.",
    imageSrc: "/journey-art/scenes/a01-evening-food.jpg",
    layers: [
      { layerId: "base_room" },
      { layerId: "kitchen_stocked" },
      { layerId: "rent_note" },
      { layerId: "phone_dead" },
      { layerId: "radio_present" },
      { layerId: "character" },
    ],
  },
  {
    id: "A01.evening.pawn",
    storyId: "A01",
    nodeId: "a01_evening",
    locationId: "room_share_evening",
    characterId: "player_default",
    expression: "tired",
    priority: 20,
    caption: "Same room — radio gone for cash; phone still dark.",
    // Existing pawn plate is unapproved and still depicts a radio. Review only.
    layers: [
      { layerId: "base_room" },
      { layerId: "kitchen_empty" },
      { layerId: "rent_note" },
      { layerId: "phone_dead" },
      { layerId: "radio_gone" },
      { layerId: "character" },
    ],
  },
  {
    id: "A01.close.default",
    storyId: "A01",
    nodeId: "a01_close",
    locationId: "room_share_evening",
    characterId: "player_default",
    expression: "tired",
    priority: 10,
    caption: "Night settles in the same room — state carried from your choices.",
    layers: [
      { layerId: "base_room" },
      {
        layerId: "kitchen_stocked",
        require: { requireFlags: { stocked_kitchen: true } },
      },
      {
        layerId: "kitchen_empty",
        require: { forbidFlags: ["stocked_kitchen"] },
      },
      {
        layerId: "rent_note",
        require: { forbidFlags: ["rent_cleared"] },
      },
      {
        layerId: "phone_alive",
        require: { requireFlags: { has_phone_credit: true } },
      },
      {
        layerId: "phone_dead",
        require: { forbidFlags: ["has_phone_credit"] },
      },
      {
        layerId: "radio_gone",
        require: { requireFlags: { pawned_radio: true } },
      },
      {
        layerId: "radio_present",
        require: { forbidFlags: ["pawned_radio"] },
      },
      { layerId: "character" },
    ],
  },

  // ——— A02 ———
  {
    id: "A02.open.baseline",
    storyId: "A02",
    nodeId: "a02_open",
    locationId: "bus_turnstile_morning",
    characterId: "player_default",
    expression: "worried",
    priority: 10,
    caption: "Morning turnstile — same face, new place. Fare gate closed until you choose.",
    layers: [
      { layerId: "base_turnstile" },
      { layerId: "fare_gate_closed" },
      {
        layerId: "phone_alive",
        require: { requireFlags: { has_phone_credit: true } },
      },
      {
        layerId: "phone_dead",
        require: { forbidFlags: ["has_phone_credit"] },
      },
      { layerId: "character" },
    ],
  },
  {
    id: "A02.workdoor.pass",
    storyId: "A02",
    nodeId: "a02_workdoor",
    locationId: "bus_turnstile_morning",
    characterId: "player_default",
    expression: "relieved",
    priority: 20,
    caption: "Gate open with a weekly pass — bus waiting at the strip.",
    layers: [
      { layerId: "base_turnstile" },
      { layerId: "fare_gate_open" },
      { layerId: "bus_waiting" },
      {
        layerId: "phone_alive",
        require: { requireFlags: { has_phone_credit: true } },
      },
      {
        layerId: "phone_dead",
        require: { forbidFlags: ["has_phone_credit"] },
      },
      { layerId: "character" },
    ],
  },
  {
    id: "A02.workdoor.single",
    storyId: "A02",
    nodeId: "a02_workdoor",
    locationId: "bus_turnstile_morning",
    characterId: "player_default",
    expression: "neutral",
    priority: 20,
    caption: "One-day fare — gate open for now; no weekly pass.",
    layers: [
      { layerId: "base_turnstile" },
      { layerId: "fare_gate_open" },
      { layerId: "bus_waiting" },
      {
        layerId: "phone_alive",
        require: { requireFlags: { has_phone_credit: true } },
      },
      {
        layerId: "phone_dead",
        require: { forbidFlags: ["has_phone_credit"] },
      },
      { layerId: "character" },
    ],
  },
  {
    id: "A02.workdoor.walk",
    storyId: "A02",
    nodeId: "a02_workdoor",
    locationId: "bus_turnstile_morning",
    characterId: "player_default",
    expression: "tired",
    priority: 20,
    caption: "Walked in — gate still closed behind you; long path worn in.",
    layers: [
      { layerId: "base_turnstile" },
      { layerId: "fare_gate_closed" },
      { layerId: "walk_path" },
      {
        layerId: "phone_alive",
        require: { requireFlags: { has_phone_credit: true } },
      },
      {
        layerId: "phone_dead",
        require: { forbidFlags: ["has_phone_credit"] },
      },
      { layerId: "character" },
    ],
  },
  {
    id: "A02.close.default",
    storyId: "A02",
    nodeId: "a02_close",
    locationId: "bus_turnstile_morning",
    characterId: "player_default",
    expression: "tired",
    priority: 10,
    caption: "End of the strip day — work props follow what you actually took.",
    layers: [
      { layerId: "base_turnstile" },
      {
        layerId: "fare_gate_open",
        require: { requireFlags: { has_bus_pass: true } },
      },
      {
        layerId: "fare_gate_closed",
        require: { forbidFlags: ["has_bus_pass"] },
      },
      {
        layerId: "bus_waiting",
        require: { requireFlags: { has_bus_pass: true } },
      },
      {
        layerId: "walk_path",
        require: { requireFlags: { a02_transit: "walk" } },
      },
      {
        layerId: "parcel_stack",
        require: { requireFlags: { a02_work: "courier" } },
      },
      {
        layerId: "sort_crate",
        require: { requireFlags: { a02_work: "sort" } },
      },
      {
        layerId: "phone_alive",
        require: { requireFlags: { has_phone_credit: true } },
      },
      {
        layerId: "phone_dead",
        require: { forbidFlags: ["has_phone_credit"] },
      },
      { layerId: "character" },
    ],
  },
];

/** Path-specific evening bindings keyed by a01_path flag. */
export const A01_EVENING_BY_PATH: Record<string, string> = {
  phone: "A01.evening.phone",
  food: "A01.evening.food",
  pawn: "A01.evening.pawn",
};

/** Path-specific A02 workdoor bindings keyed by a02_transit. */
export const A02_WORKDOOR_BY_TRANSIT: Record<string, string> = {
  pass: "A02.workdoor.pass",
  single: "A02.workdoor.single",
  walk: "A02.workdoor.walk",
};

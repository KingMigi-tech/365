/**
 * Locked character bible for Connected Lives — A01 + A02 first.
 * Player identity comes from the user-supplied portrait.
 */

export type JourneyCharacterId =
  | "player_default"
  | "npc_pawn_broker"
  | "npc_strip_supervisor"
  | "npc_collector_cousin";

export type JourneyCharacterDef = {
  id: JourneyCharacterId;
  displayName: string;
  role: string;
  /** Stories that may show this character. */
  stories: Array<"A01" | "A02">;
  /** Hero / primary public path. */
  imageSrc: string;
  /** Optional expression sheet or secondary view. */
  sheetSrc?: string;
  continuityNotes: string;
};

export const JOURNEY_CHARACTERS: JourneyCharacterDef[] = [
  {
    id: "player_default",
    displayName: "Player",
    role: "Protagonist — your portrait; same face across A01 and A02",
    stories: ["A01", "A02"],
    imageSrc: "/journey-art/characters/player-portrait.jpg",
    sheetSrc: "/journey-art/characters/player-sheet.jpg",
    continuityNotes:
      "Short rounded afro with taper fade; neat beard + mustache; stud earring; olive crew-neck in-world wardrobe. Expressions on sheet: worried / relieved / tired / determined.",
  },
  {
    id: "npc_pawn_broker",
    displayName: "Pawn broker",
    role: "A01 — pawn window / asset sale beat",
    stories: ["A01"],
    imageSrc: "/journey-art/characters/npc-pawn-broker.jpg",
    continuityNotes: "Middle-aged, greying short hair, worn brown jacket, tired practical face.",
  },
  {
    id: "npc_strip_supervisor",
    displayName: "Strip supervisor",
    role: "A02 — industrial strip work offers",
    stories: ["A02"],
    imageSrc: "/journey-art/characters/npc-strip-supervisor.jpg",
    continuityNotes: "Short dark hair, high-vis vest, clipboard, firm but fair.",
  },
  {
    id: "npc_collector_cousin",
    displayName: "Collector’s cousin",
    role: "A02 — appears when flyer loan debt is active",
    stories: ["A02"],
    imageSrc: "/journey-art/characters/npc-collector-cousin.jpg",
    continuityNotes: "Lean late-20s, watchful, thin jacket — social pressure, not a cartoon villain.",
  },
];

export function charactersForStory(storyId: "A01" | "A02"): JourneyCharacterDef[] {
  return JOURNEY_CHARACTERS.filter((c) => c.stories.includes(storyId));
}

export function getPlayerCharacter(): JourneyCharacterDef {
  return JOURNEY_CHARACTERS.find((c) => c.id === "player_default")!;
}

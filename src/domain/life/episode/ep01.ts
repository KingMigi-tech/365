import { applyLifeAction } from "../engine";
import { formatMoneyMinor } from "../ledger";
import type { LifeState } from "../types";

export const EPISODE_01_ID = "ep01_last_hundred";
export const EPISODE_01_STORY_ID = "A01";
export const OPENING_ART = "/journey-art/scenes/a01-room-rent-worry.jpg";
/** Runtime derivatives of founder-approved 26 Nov 2026 masters. Opening remains the historical plate. */
export const EPISODE_ART = {
  opening: OPENING_ART,
  phone: "/journey-art/scenes/a01-evening-phone-v2.jpg",
  food: "/journey-art/scenes/a01-evening-food-v2.jpg",
  pawn: "/journey-art/scenes/a01-evening-pawn-v3.jpg",
} as const;

export type EpisodeArtKey = keyof typeof EPISODE_ART;
export type EpisodeLine = { speaker: "The room" | "You" | "Landlord" | "Next morning"; text: string };
export type EpisodeWindowLayout = { left: string; top: string; width: string; height: string };
export type EpisodeBeat = {
  id: string;
  scene: number;
  title: string;
  kind: "dialogue" | "choice" | "end";
  imageSrc: string;
  artKey: EpisodeArtKey;
  windowLayout: EpisodeWindowLayout;
  lines: EpisodeLine[];
  framing?: "wide" | "reaction" | "phone";
  message?: string;
};

/** Window rain regions keyed by plate composition, not filename substrings. */
export const EPISODE_WINDOW: Record<EpisodeArtKey, EpisodeWindowLayout> = {
  opening: { left: "72%", top: "0%", width: "18%", height: "58%" },
  phone: { left: "70%", top: "4%", width: "22%", height: "48%" },
  food: { left: "70%", top: "4%", width: "22%", height: "48%" },
  pawn: { left: "70%", top: "4%", width: "22%", height: "48%" },
};

/** Approved consequence plates from Life Engine path flags. Opening for pre-decision / unknown. */
export function episodeArt(state: LifeState): { imageSrc: string; artKey: EpisodeArtKey; windowLayout: EpisodeWindowLayout } {
  const path = state.player.storyFlags.a01_path;
  const artKey: EpisodeArtKey = path === "phone" || path === "food" || path === "pawn" ? path : "opening";
  return { imageSrc: EPISODE_ART[artKey], artKey, windowLayout: EPISODE_WINDOW[artKey] };
}

export function episodeAnchor(state: LifeState): string {
  return JSON.stringify([state.world.worldId, state.narrative.activeStoryId, state.narrative.nodeId,
    state.history.length, state.world.simulatedDay, state.player.storyFlags.a01_path,
    state.player.storyFlags.a01_rent, state.player.completedStories.includes("A01")]);
}

/** Project presentation from engine state, never from a visual choice. */
export function episodeBeats(state: LifeState): EpisodeBeat[] {
  if (state.world.scenarioId !== "connected_lives") return [];
  const art = episodeArt(state);
  const line = (speaker: EpisodeLine["speaker"], text: string): EpisodeLine => ({ speaker, text });
  const beat = (id: string, title: string, lines: EpisodeLine[], extra: Partial<EpisodeBeat> = {}): EpisodeBeat =>
    ({ id, title, lines, scene: 5, kind: "dialogue", ...art, ...extra });
  if (state.player.completedStories.includes("A01")) {
    const scouted = state.player.storyFlags.saw_parcel_flyer === true;
    return [
      beat("ending", "What you carry forward", [
        line("You", scouted ? "I followed the parcel route. Now I know where to look. I can feel the lost sleep." : "For now, I let myself rest. Tomorrow can have the rest of me."),
        line("Next morning", state.player.storyFlags.has_phone_credit === true ? "Your phone has credit. Courier work is a door you can try." : "Without phone credit, the courier route remains out of reach. Other work still waits."),
      ]),
      beat("credits", "The Last Hundred", [], { kind: "end" }),
    ];
  }
  if (state.narrative.activeStoryId !== "A01") return [];
  switch (state.narrative.nodeId) {
    case "a01_open": {
      const due = `Room share: ${formatMoneyMinor(state.player.nextBillAmountMinor)}, due on world day ${state.player.nextBillDay}.`;
      return [
        beat("opening", "A room of your own. Almost.", [
          line("The room", "The lamp is the warmest thing in the apartment. Outside, the city keeps going."),
          line("You", `${formatMoneyMinor(state.cashMinor)} left. Enough to do something. Not everything.`),
        ], { scene: 1 }),
        beat("landlord", "An incoming message", [line("Landlord", due), line("You", "I read it twice. The number doesn't change.")], { scene: 2, framing: "phone", message: due }),
        beat("reaction", "The things you don't say", [
          line("You", "The phone needs credit. The kitchen needs food. And there's the radio."),
          line("The room", "You stay at the table a little longer."),
        ], { scene: 3, framing: "reaction" }),
        beat("first-choice", "What needs to last until tomorrow?", [], { scene: 4, kind: "choice" }),
      ];
    }
    case "a01_evening": {
      const path = state.player.storyFlags.a01_path;
      const consequence = path === "phone"
        ? [line("The room", "The screen lights up. The cupboard is still bare."), line("You", "At least work can reach me now.")]
        : path === "food"
          ? [line("The room", "Rice, eggs, soap. You put each one down carefully. The phone stays dark."), line("You", "Tonight, I can eat. Tomorrow I'll have to find work another way.")]
          : [line("The room", "The radio is pawned. You return with cash, and one less thing of your own."), line("You", "I bought some time. The quiet came with it.")];
      return [beat("consequence", path === "phone" ? "A line to the outside" : path === "food" ? "Something for tonight" : "The space it leaves", consequence),
        beat("rent-message", "The price of time", [
          line("The room", state.player.storyFlags.has_phone_credit === true ? "Another message arrives. This one offers a choice." : "A neighbour knocks, passing on the landlord's offer."),
          line("You", "Pay early, hold on to the cash, or take the loan from that flyer. Each leaves a different tomorrow."),
        ]),
        beat("rent-choice", "How will you face the rent?", [], { kind: "choice" })];
    }
    case "a01_close": {
      const rent = state.player.storyFlags.a01_rent;
      const receipt = rent === "early" ? "Rent is paid. I can stop counting that part. There isn't much left to count."
        : rent === "loan" ? "The loan gave me cash, not income. Its repayment has a date now."
          : "I've kept the cash. I've kept the deadline too.";
      return [beat("rent-consequence", "A different kind of weight", [line("You", receipt),
        line("The room", `The next recorded obligation is ${state.player.nextBillLabel}: ${formatMoneyMinor(state.player.nextBillAmountMinor)} on world day ${state.player.nextBillDay}.`)]),
        beat("closing-choice", "Before the city wakes", [], { kind: "choice" })];
    }
    default: return [];
  }
}

export function episodePosition(state: LifeState) {
  const beats = episodeBeats(state);
  const saved = state.episodePlayback;
  const index = saved?.version === 1 && saved.anchor === episodeAnchor(state)
    ? beats.findIndex((b) => b.id === saved.beatId) : -1;
  const beatIndex = Math.max(0, index);
  const maxLine = Math.max(0, (beats[beatIndex]?.lines.length ?? 1) - 1);
  const lineIndex = index >= 0 && Number.isInteger(saved?.lineIndex) ? Math.max(0, Math.min(maxLine, saved!.lineIndex)) : 0;
  return { beats, beatIndex, lineIndex, beat: beats[beatIndex] };
}

export function saveEpisodePosition(state: LifeState, beatIndex: number, lineIndex = 0): LifeState {
  const beat = episodeBeats(state)[beatIndex];
  if (!beat) return state;
  return { ...state, episodePlayback: { version: 1, anchor: episodeAnchor(state), beatId: beat.id, lineIndex } };
}

export function advanceEpisode(state: LifeState, skip = false): LifeState {
  const { beats, beat, beatIndex, lineIndex } = episodePosition(state);
  if (!beat || beat.kind !== "dialogue") return state;
  if (skip) {
    const next = beats.findIndex((b, i) => i > beatIndex && b.kind !== "dialogue");
    return saveEpisodePosition(state, next < 0 ? beats.length - 1 : next);
  }
  return lineIndex < beat.lines.length - 1 ? saveEpisodePosition(state, beatIndex, lineIndex + 1)
    : saveEpisodePosition(state, Math.min(beatIndex + 1, beats.length - 1));
}

export function chooseEpisode(state: LifeState, choiceId: string, expectedNode: string): LifeState {
  const requestId = `${state.world.worldId}:episode01:${expectedNode}`;
  if (state.appliedRequestIds.includes(requestId)) return state;
  const { beat } = episodePosition(state);
  if (state.narrative.activeStoryId !== "A01" || state.narrative.nodeId !== expectedNode || beat?.kind !== "choice") {
    throw new Error("This choice has moved on. Resume the current scene.");
  }
  return saveEpisodePosition(applyLifeAction(state, { type: "choose", choiceId, requestId }), 0);
}

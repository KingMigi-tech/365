import type { NarrativeStoryDef } from "../schema";
import { storyA01 } from "./a01-last-hundred";
import { storyA02 } from "./a02-bus-pass";
import { storyB01 } from "./b01-warehouse";
import { storyC01 } from "./c01-side-stall";
import { storyD01 } from "./d01-first-share";

export const PLAYABLE_STORIES: NarrativeStoryDef[] = [
  storyA01,
  storyA02,
  storyB01,
  storyC01,
  storyD01,
];

export const PLAYABLE_BY_ID: Record<string, NarrativeStoryDef> = Object.fromEntries(
  PLAYABLE_STORIES.map((s) => [s.id, s]),
);

export function getPlayableStory(id: string): NarrativeStoryDef | undefined {
  return PLAYABLE_BY_ID[id];
}

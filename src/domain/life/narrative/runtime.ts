import type { ActiveEvent, LifeState, StoryChoice } from "../types";
import { applyNarrativeEffects } from "./apply";
import { meetsEligibility } from "./eligibility";
import { getPlayableStory, PLAYABLE_STORIES } from "./stories";
import type { NarrativeChoice, NarrativeRuntime, NarrativeStoryDef } from "./schema";

export function emptyNarrative(): NarrativeRuntime {
  return {
    activeStoryId: null,
    nodeId: null,
    pending: [],
    lastEndingId: null,
  };
}

export function startStory(state: LifeState, storyId: string): LifeState {
  const story = getPlayableStory(storyId);
  if (!story) throw new Error(`Unknown or non-playable story: ${storyId}`);
  if (!meetsEligibility(state, story.eligibility)) {
    throw new Error(`Not eligible for ${storyId} yet.`);
  }
  return {
    ...state,
    narrative: {
      ...state.narrative,
      activeStoryId: story.id,
      nodeId: story.startNodeId,
      lastEndingId: null,
      pending: state.narrative.pending.filter((p) => p.storyId !== storyId),
    },
  };
}

function choiceToUi(c: NarrativeChoice): StoryChoice {
  return {
    id: c.id,
    label: c.label,
    summary: c.summary,
    costMinor: c.costMinor,
    hoursCost: c.hoursCost,
    riskNote: c.riskNote,
  };
}

export function projectNarrativeEvent(state: LifeState): ActiveEvent | null {
  const { activeStoryId, nodeId } = state.narrative;
  if (!activeStoryId || !nodeId) return null;
  const story = getPlayableStory(activeStoryId);
  if (!story) return null;
  const node = story.nodes[nodeId];
  if (!node) return null;

  const choices = node.choices.filter((c) => meetsEligibility(state, c.require));
  if (!choices.length) {
    return {
      eventId: `${story.id}:${node.id}:blocked`,
      title: node.title,
      body: `${node.body}\n\n(No affordable/eligible choices right now — try Continue Day after changing your cash situation, or reset.)`,
      educationalObjective: node.educationalObjective,
      choices: [
        {
          id: "__narrative_wait",
          label: "Acknowledge and wait",
          summary: "No state change. Continue Day to advance time.",
          costMinor: 0,
          hoursCost: 0,
          riskNote: "Dead-end until eligibility changes.",
        },
      ],
    };
  }

  return {
    eventId: `${story.id}:${node.id}`,
    title: `${story.id} · ${node.title}`,
    body: node.body,
    educationalObjective: node.educationalObjective,
    choices: choices.map(choiceToUi),
  };
}

export function applyNarrativeChoice(
  state: LifeState,
  choiceId: string,
  requestId: string,
): { state: LifeState; notes: string[]; ended: boolean; endingId?: string; lesson?: string } {
  if (choiceId === "__narrative_wait") {
    return { state, notes: ["Waiting for a viable option."], ended: false };
  }

  const storyId = state.narrative.activeStoryId;
  const nodeId = state.narrative.nodeId;
  if (!storyId || !nodeId) throw new Error("No active narrative story.");
  const story = getPlayableStory(storyId);
  if (!story) throw new Error("Active story missing.");
  const node = story.nodes[nodeId];
  if (!node) throw new Error("Active node missing.");
  const choice = node.choices.find((c) => c.id === choiceId);
  if (!choice) throw new Error("Unknown choice.");
  if (!meetsEligibility(state, choice.require)) {
    throw new Error("You no longer meet the requirements for that choice.");
  }

  let next = {
    ...state,
    player: {
      ...state.player,
      hoursAvailableToday: Math.max(0, state.player.hoursAvailableToday - choice.hoursCost),
      decisionHistory: [...state.player.decisionHistory, choice.id],
    },
  };

  const applied = applyNarrativeEffects(next, choice.effects, `${requestId}:${choice.id}`);
  next = applied.state;
  const notes = [...applied.notes];

  if (choice.next.startsWith("end:")) {
    const endingId = choice.next.slice(4);
    next = {
      ...next,
      narrative: {
        ...next.narrative,
        activeStoryId: null,
        nodeId: null,
        lastEndingId: endingId,
      },
    };
    notes.push(`Chapter beat ended (${endingId}).`);
    notes.push(`Lesson: ${story.lesson}`);
    const follow = pickNextPlayable(next);
    if (follow) {
      next = startStory(next, follow.id);
      notes.push(`Continuing into ${follow.id}: ${follow.title}.`);
      return { state: next, notes, ended: true, endingId, lesson: story.lesson };
    }
    return { state: next, notes, ended: true, endingId, lesson: story.lesson };
  }

  next = {
    ...next,
    narrative: {
      ...next.narrative,
      nodeId: choice.next,
    },
  };
  return { state: next, notes, ended: false };
}

export function processPendingStories(state: LifeState): LifeState {
  if (state.world.scenarioId !== "connected_lives") return state;
  if (state.narrative.activeStoryId) return state;
  const due = state.narrative.pending
    .filter((p) => p.unlockDay <= state.world.simulatedDay)
    .sort((a, b) => a.unlockDay - b.unlockDay);
  for (const p of due) {
    const story = getPlayableStory(p.storyId);
    if (!story) continue;
    if (!meetsEligibility(state, story.eligibility)) continue;
    return startStory(state, story.id);
  }
  // Opportunistic: any playable eligible story not completed
  const follow = pickNextPlayable(state);
  if (follow) return startStory(state, follow.id);
  return state;
}

export function pickNextPlayable(state: LifeState): NarrativeStoryDef | null {
  if (state.world.scenarioId !== "connected_lives") return null;
  const completed = new Set(state.player.completedStories);
  const pendingIds = new Set(
    state.narrative.pending
      .filter((p) => p.unlockDay <= state.world.simulatedDay)
      .map((p) => p.storyId),
  );
  const ordered = [...PLAYABLE_STORIES].sort((a, b) => {
    const ap = pendingIds.has(a.id) ? 0 : 1;
    const bp = pendingIds.has(b.id) ? 0 : 1;
    return ap - bp || a.id.localeCompare(b.id);
  });
  for (const s of ordered) {
    if (completed.has(s.id)) continue;
    if (!meetsEligibility(state, s.eligibility)) continue;
    return s;
  }
  return null;
}

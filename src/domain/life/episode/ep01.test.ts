import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { applyLifeAction, withActiveEvent } from "../engine";
import { cashFromLedger } from "../ledger";
import { createInitialLifeState } from "../scenarios";
import { exportWorldJson, parseWorldBackupJson } from "../store";
import { advanceEpisode, chooseEpisode, episodeBeats, episodePosition, EPISODE_ART, saveEpisodePosition } from "./ep01";

const start = () => withActiveEvent(createInitialLifeState({ scenarioId: "connected_lives", seed: 365010 }));
const openings = [
  { id: "a01_keep_phone", path: "phone", cash: 8500 },
  { id: "a01_food_first", path: "food", cash: 7800 },
  { id: "a01_pawn_radio", path: "pawn", cash: 13500 },
];
const rents = [
  { id: "a01_pay_early", path: "early", delta: -7500, bill: 8000, day: 16 },
  { id: "a01_wait_rent", path: "deferred", delta: 0, bill: 8000, day: 4 },
  { id: "a01_payday_loan", path: "loan", delta: 4000, bill: 5500, day: 9 },
];

describe("Episode 01 engine-backed playthrough", () => {
  for (const open of openings) for (const rent of rents) for (const end of ["a01_finish_rest", "a01_finish_scout"]) {
    it(`${open.path} / ${rent.path} / ${end}: ledger, obligation, restore and follow-on`, () => {
      let state = advanceEpisode(start(), true);
      state = chooseEpisode(state, open.id, "a01_open");
      expect(state.cashMinor).toBe(open.cash);
      expect(state.player.storyFlags.a01_path).toBe(open.path);
      expect(episodePosition(state).beat.id).toBe("consequence");
      expect(chooseEpisode(state, open.id, "a01_open")).toBe(state);
      state = chooseEpisode(advanceEpisode(state, true), rent.id, "a01_evening");
      expect(state.cashMinor).toBe(open.cash + rent.delta);
      expect(state.player.storyFlags.a01_rent).toBe(rent.path);
      expect(state.player.nextBillAmountMinor).toBe(rent.bill);
      expect(state.player.nextBillDay).toBe(rent.day);
      expect(state.player.debtMinor).toBe(rent.path === "loan" ? 4000 : 0);
      const restored = parseWorldBackupJson(exportWorldJson(advanceEpisode(state)));
      expect(restored.ok).toBe(true);
      if (!restored.ok) throw new Error(restored.error);
      state = restored.life;
      expect(episodePosition(state).lineIndex).toBe(1);
      state = chooseEpisode(advanceEpisode(state, true), end, "a01_close");
      expect(state.player.completedStories).toContain("A01");
      expect(state.history).toHaveLength(3);
      expect(state.world.simulatedDay).toBe(4);
      expect(state.cashMinor).toBe(cashFromLedger(state.ledger));
      expect(new Set(state.ledger.map((e) => e.idempotencyKey)).size).toBe(state.ledger.length);
      expect(episodePosition(state).beat.id).toBe("ending");
      expect(state.narrative.activeStoryId).toBe("A02");
      expect(advanceEpisode(state, true).history).toEqual(state.history);
      const transit = applyLifeAction(state, { type: "choose", choiceId: "a02_walk", requestId: "walk" });
      expect(transit.activeEvent?.choices.some((c) => c.id === "a02_parcels")).toBe(open.path === "phone");
      expect(state.narrative.pending.some((p) => p.storyId === (end === "a01_finish_scout" ? "C01" : "B01"))).toBe(true);
    });
  }
  it("dialogue, skipping and exact backup restore never alter engine state", () => {
    const state = start();
    let next = advanceEpisode(state);
    next = advanceEpisode(next);
    expect(episodePosition(next).beat.id).toBe("landlord");
    const restored = parseWorldBackupJson(exportWorldJson(next));
    if (!restored.ok) throw new Error(restored.error);
    expect(episodePosition(restored.life).beat.id).toBe("landlord");
    const { episodePlayback: cursor, ...economic } = next;
    expect(cursor).toBeDefined();
    expect(economic).toEqual(state);
    expect(episodePosition(advanceEpisode(next, true)).beat.kind).toBe("choice");
  });
  it("old saves and stale presentation positions follow the current engine node", () => {
    const state = advanceEpisode(start());
    const next = applyLifeAction(state, { type: "choose", choiceId: "a01_food_first", requestId: "from-world" });
    expect(episodePosition(next).beat.id).toBe("consequence");
    expect(episodePosition(next).lineIndex).toBe(0);
    expect(episodePosition({ ...next, episodePlayback: undefined }).beat.id).toBe("consequence");
    expect(episodePosition(saveEpisodePosition(next, 0, 900)).lineIndex).toBe(1);
  });
  it("does not offer an episode for legacy scenarios or commit before a choice moment", () => {
    expect(episodeBeats(withActiveEvent(createInitialLifeState({ scenarioId: "new_professional", seed: 2 })))).toEqual([]);
    expect(() => chooseEpisode(start(), "a01_keep_phone", "a01_open")).toThrow(/moved on/);
  });
  it("maps each first choice to its founder-approved consequence plate from engine state", () => {
    for (const src of Object.values(EPISODE_ART)) expect(existsSync(path.join(process.cwd(), "public", src.slice(1)))).toBe(true);
    const expected = {
      a01_keep_phone: { path: "phone", src: EPISODE_ART.phone },
      a01_food_first: { path: "food", src: EPISODE_ART.food },
      a01_pawn_radio: { path: "pawn", src: EPISODE_ART.pawn },
    } as const;
    for (const [choiceId, want] of Object.entries(expected)) {
      const state = chooseEpisode(advanceEpisode(start(), true), choiceId, "a01_open");
      const beat = episodePosition(state).beat;
      expect(state.player.storyFlags.a01_path).toBe(want.path);
      expect(beat.imageSrc).toBe(want.src);
      expect(beat.artKey).toBe(want.path);
      const restored = parseWorldBackupJson(exportWorldJson(state));
      expect(restored.ok).toBe(true);
      if (restored.ok) {
        expect(episodePosition(restored.life).beat.imageSrc).toBe(want.src);
        expect(restored.life.cashMinor).toBe(state.cashMinor);
        expect(restored.life.history).toEqual(state.history);
      }
      expect(chooseEpisode(state, choiceId, "a01_open")).toBe(state);
    }
  });
});

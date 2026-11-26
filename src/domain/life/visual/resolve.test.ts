import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { applyLifeAction, withActiveEvent } from "../engine";
import { startStory } from "../narrative/runtime";
import { createInitialLifeState } from "../scenarios";
import type { LifeState } from "../types";
import { resolveScene } from "./resolve";
import { SCENE_BINDINGS } from "./catalogue";

function startA01() {
  return withActiveEvent(
    createInitialLifeState({ scenarioId: "connected_lives", seed: 365010 }),
  );
}

function startA02FromPhonePath(): LifeState {
  let s = startA01();
  s = choose(s, "a01_keep_phone", "a02-setup-phone");
  s = choose(s, "a01_wait_rent", "a02-setup-rent");
  s = choose(s, "a01_finish_rest", "a02-setup-end");
  // Clear active story so A02 can start; A01 already completed by finish choice.
  s = {
    ...s,
    narrative: {
      ...s.narrative,
      activeStoryId: null,
      nodeId: null,
      pending: s.narrative.pending.filter((p) => p.storyId !== "A02"),
    },
  };
  return withActiveEvent(startStory(s, "A02"));
}

function choose(state: ReturnType<typeof startA01>, choiceId: string, req: string) {
  return applyLifeAction(state, { type: "choose", choiceId, requestId: req });
}

describe("Journey Visual Engine resolve", () => {
  it("shows baseline room layers on A01 open", () => {
    const s = startA01();
    const scene = resolveScene(s);
    expect(scene).not.toBeNull();
    expect(scene!.bindingId).toBe("A01.open.baseline");
    expect(scene!.characterId).toBe("player_default");
    expect(scene!.locationId).toBe("room_share_evening");
    expect(scene!.imageSrc).toBe("/journey-art/scenes/a01-room-rent-worry.jpg");
    expect(scene!.activeLayers).toEqual(
      expect.arrayContaining(["base_room", "phone_dead", "kitchen_empty", "radio_present", "character"]),
    );
    expect(scene!.activeLayers).not.toContain("phone_alive");
    expect(scene!.activeLayers).not.toContain("kitchen_stocked");
  });

  it("phone decision lights the phone; food decision stocks the kitchen — same character & room", () => {
    const base = startA01();
    const phone = choose(base, "a01_keep_phone", "v-phone");
    const food = choose(base, "a01_food_first", "v-food");

    const phoneScene = resolveScene(phone)!;
    const foodScene = resolveScene(food)!;

    expect(phoneScene.characterId).toBe(foodScene.characterId);
    expect(phoneScene.locationId).toBe(foodScene.locationId);
    expect(phoneScene.bindingId).toBe("A01.evening.phone");
    expect(foodScene.bindingId).toBe("A01.evening.food");

    expect(phoneScene.activeLayers).toContain("phone_alive");
    expect(phoneScene.activeLayers).not.toContain("phone_dead");
    expect(phoneScene.activeLayers).toContain("kitchen_empty");
    expect(phoneScene.activeLayers).not.toContain("kitchen_stocked");

    expect(foodScene.activeLayers).toContain("phone_dead");
    expect(foodScene.activeLayers).toContain("kitchen_stocked");
    expect(foodScene.activeLayers).not.toContain("phone_alive");
  });

  it("pawn path removes radio but keeps same character kit", () => {
    const pawn = choose(startA01(), "a01_pawn_radio", "v-pawn");
    const scene = resolveScene(pawn)!;
    expect(scene.bindingId).toBe("A01.evening.pawn");
    expect(scene.characterId).toBe("player_default");
    expect(scene.activeLayers).toContain("radio_gone");
    expect(scene.activeLayers).not.toContain("radio_present");
    expect(scene.imageSrc).toBe("/journey-art/scenes/a01-evening-pawn-v3.jpg");
  });

  it("evening plates follow approved phone/food/pawn derivatives", () => {
    const phone = resolveScene(choose(startA01(), "a01_keep_phone", "art-phone"))!;
    const food = resolveScene(choose(startA01(), "a01_food_first", "art-food"))!;
    const pawn = resolveScene(choose(startA01(), "a01_pawn_radio", "art-pawn"))!;
    expect(phone.imageSrc).toBe("/journey-art/scenes/a01-evening-phone-v2.jpg");
    expect(food.imageSrc).toBe("/journey-art/scenes/a01-evening-food-v2.jpg");
    expect(pawn.imageSrc).toBe("/journey-art/scenes/a01-evening-pawn-v3.jpg");
  });

  it("close node layers follow saved flags (phone + food mutually exclusive props)", () => {
    let s = choose(startA01(), "a01_keep_phone", "c-phone");
    s = choose(s, "a01_wait_rent", "c-rent");
    const scene = resolveScene(s)!;
    expect(scene.bindingId).toBe("A01.close.default");
    expect(scene.activeLayers).toContain("phone_alive");
    expect(scene.activeLayers).toContain("kitchen_empty");
    expect(scene.activeLayers).toContain("rent_note");
    expect(scene.activeLayers).not.toContain("kitchen_stocked");
  });

  it("does not invent bindings outside the catalogue", () => {
    const s = startA01();
    s.narrative.activeStoryId = "Z99";
    s.narrative.nodeId = "nope";
    expect(resolveScene(s)).toBeNull();
  });

  it("catalogue covers at most two approved stories (A01, A02)", () => {
    const stories = [...new Set(SCENE_BINDINGS.map((b) => b.storyId))].sort();
    expect(stories).toEqual(["A01", "A02"]);
  });

  it("every catalogue imageSrc file exists under public/", () => {
    const plated = SCENE_BINDINGS.filter((b) => b.imageSrc);
    expect(plated.length).toBeGreaterThanOrEqual(1);
    for (const b of plated) {
      const rel = b.imageSrc!.replace(/^\//, "");
      const disk = path.join(process.cwd(), "public", rel);
      expect(existsSync(disk), `missing asset for ${b.id}: ${disk}`).toBe(true);
    }
  });

  it("only founder-approved A01 plates are wired for gameplay", () => {
    const plated = SCENE_BINDINGS.filter((b) => b.imageSrc).map((b) => b.id);
    expect(plated).toEqual([
      "A01.open.baseline",
      "A01.evening.phone",
      "A01.evening.food",
      "A01.evening.pawn",
    ]);
  });

  it("A02 transit choices change gate/bus layers; same character kit", () => {
    const s = startA02FromPhonePath();
    expect(s.narrative.activeStoryId).toBe("A02");
    const open = resolveScene(s)!;
    expect(open.locationId).toBe("bus_turnstile_morning");
    expect(open.characterId).toBe("player_default");
    expect(open.activeLayers).toContain("fare_gate_closed");
    expect(open.activeLayers).toContain("phone_alive");

    const pass = choose(s, "a02_weekly_pass", "a02-pass");
    const walk = choose(s, "a02_walk", "a02-walk");
    const passScene = resolveScene(pass)!;
    const walkScene = resolveScene(walk)!;

    expect(passScene.characterId).toBe(walkScene.characterId);
    expect(passScene.bindingId).toBe("A02.workdoor.pass");
    expect(walkScene.bindingId).toBe("A02.workdoor.walk");
    expect(passScene.activeLayers).toContain("fare_gate_open");
    expect(passScene.activeLayers).toContain("bus_waiting");
    expect(walkScene.activeLayers).toContain("walk_path");
    expect(walkScene.activeLayers).toContain("fare_gate_closed");
  });
});

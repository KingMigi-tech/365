import { describe, expect, it } from "vitest";
import { applyLifeAction, withActiveEvent } from "../engine";
import { createInitialLifeState } from "../scenarios";
import { catalogueStats, STORY_CATALOGUE } from "./catalogue";
import { PLAYABLE_STORIES } from "./stories";

describe("narrative catalogue", () => {
  it("lists exactly 50 scenarios with category quotas", () => {
    const stats = catalogueStats();
    expect(stats.total).toBe(50);
    expect(stats.byCat.A).toBe(10);
    expect(stats.byCat.B).toBe(8);
    expect(stats.byCat.C).toBe(8);
    expect(stats.byCat.D).toBe(8);
    expect(stats.byCat.E).toBe(6);
    expect(stats.byCat.F).toBe(5);
    expect(stats.byCat.G).toBe(5);
    expect(stats.playable).toBe(5);
    expect(new Set(STORY_CATALOGUE.map((s) => s.id)).size).toBe(50);
  });

  it("playable stories have unique choice ids and reachable ends", () => {
    for (const story of PLAYABLE_STORIES) {
      const choiceIds = new Set<string>();
      for (const node of Object.values(story.nodes)) {
        expect(node.choices.length).toBeGreaterThanOrEqual(1);
        for (const c of node.choices) {
          expect(choiceIds.has(c.id)).toBe(false);
          choiceIds.add(c.id);
          if (!c.next.startsWith("end:")) {
            expect(story.nodes[c.next]).toBeTruthy();
          }
        }
      }
      expect(story.nodes[story.startNodeId]).toBeTruthy();
    }
  });
});

describe("connected lives — distinct outcomes", () => {
  function start() {
    return withActiveEvent(
      createInitialLifeState({ scenarioId: "connected_lives", seed: 365010 }),
    );
  }

  function choose(state: ReturnType<typeof start>, choiceId: string, req: string) {
    return applyLifeAction(state, { type: "choose", choiceId, requestId: req });
  }

  it("starts A01 with $100 and three different first-move cash results", () => {
    const base = start();
    expect(base.cashMinor).toBe(10_000);
    expect(base.narrative.activeStoryId).toBe("A01");

    const phone = choose(structuredClone(base), "a01_keep_phone", "p1");
    const food = choose(structuredClone(base), "a01_food_first", "f1");
    const pawn = choose(structuredClone(base), "a01_pawn_radio", "w1");

    expect(phone.cashMinor).toBe(10_000 - 1_500);
    expect(food.cashMinor).toBe(10_000 - 2_200);
    expect(pawn.cashMinor).toBe(10_000 + 3_500);
    expect(phone.player.storyFlags.a01_path).toBe("phone");
    expect(food.player.storyFlags.a01_path).toBe("food");
    expect(pawn.player.storyFlags.a01_path).toBe("pawn");
    expect(new Set([phone.cashMinor, food.cashMinor, pawn.cashMinor]).size).toBe(3);
  });

  it("flyer loan increases debt while deferring rent does not", () => {
    let loan = start();
    loan = choose(loan, "a01_keep_phone", "l0");
    // evening node — need to pick loan
    const loanChoice = loan.activeEvent?.choices.find((c) => c.id === "a01_payday_loan");
    expect(loanChoice).toBeTruthy();
    loan = choose(loan, "a01_payday_loan", "l1");
    expect(loan.player.debtMinor).toBe(4_000);

    let defer = start();
    defer = choose(defer, "a01_keep_phone", "d0");
    defer = choose(defer, "a01_wait_rent", "d1");
    expect(defer.player.debtMinor).toBe(0);
    expect(defer.player.storyFlags.a01_rent).toBe("deferred");
    expect(loan.player.debtMinor).not.toBe(defer.player.debtMinor);
  });

  it("is deterministic for the same seed and choice sequence", () => {
    const seq = ["a01_keep_phone", "a01_wait_rent", "a01_finish_rest"] as const;
    function run() {
      let s = start();
      seq.forEach((id, i) => {
        s = choose(s, id, `det-${i}`);
      });
      return {
        cash: s.cashMinor,
        flags: s.player.storyFlags,
        completed: s.player.completedStories,
        day: s.world.simulatedDay,
      };
    }
    expect(run()).toEqual(run());
  });
});

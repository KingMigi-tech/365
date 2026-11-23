import { describe, expect, it } from "vitest";
import { applyLifeAction, withActiveEvent } from "./engine";
import { cashFromLedger } from "./ledger";
import { createInitialLifeState } from "./scenarios";

describe("life engine", () => {
  it("does not change money on create/resume without an action", () => {
    const a = withActiveEvent(
      createInitialLifeState({ scenarioId: "ten_dollar_start", seed: 42 }),
    );
    const b = withActiveEvent(structuredClone(a));
    expect(a.cashMinor).toBe(1_000);
    expect(b.cashMinor).toBe(a.cashMinor);
    expect(a.world.simulatedDay).toBe(1);
  });

  it("advances one world day only through applyLifeAction", () => {
    let state = withActiveEvent(
      createInitialLifeState({ scenarioId: "ten_dollar_start", seed: 7 }),
    );
    const day = state.world.simulatedDay;
    const choice = state.activeEvent!.choices[0]!;
    state = applyLifeAction(state, {
      type: "choose",
      choiceId: choice.id,
      requestId: "req-1",
    });
    expect(state.world.simulatedDay).toBe(day + 1);
    expect(state.history).toHaveLength(1);
  });

  it("is idempotent on requestId (no double pay / double day)", () => {
    let state = withActiveEvent(
      createInitialLifeState({ scenarioId: "ten_dollar_start", seed: 9 }),
    );
    const choice = state.activeEvent!.choices.find((c) => c.id === "td_paid_task")!;
    state = applyLifeAction(state, {
      type: "choose",
      choiceId: choice.id,
      requestId: "same",
    });
    const cash = state.cashMinor;
    const day = state.world.simulatedDay;
    state = applyLifeAction(state, {
      type: "choose",
      choiceId: choice.id,
      requestId: "same",
    });
    expect(state.cashMinor).toBe(cash);
    expect(state.world.simulatedDay).toBe(day);
  });

  it("rejects unaffordable spending without corrupting the ledger", () => {
    let state = withActiveEvent(
      createInitialLifeState({ scenarioId: "ten_dollar_start", seed: 3 }),
    );
    // Force a bill larger than cash via direct choose when event allows — use savings transfer too big
    state = {
      ...state,
      activeEvent: {
        eventId: "test_bill",
        title: "Test",
        body: "x",
        educationalObjective: "x",
        choices: [
          {
            id: "np_save_50",
            label: "Save too much",
            summary: "",
            costMinor: 50_000,
            hoursCost: 0,
            riskNote: "",
          },
        ],
      },
    };
    const before = cashFromLedger(state.ledger);
    expect(() =>
      applyLifeAction(state, { type: "choose", choiceId: "np_save_50", requestId: "x" }),
    ).toThrow(/Not enough cash/);
    expect(cashFromLedger(state.ledger)).toBe(before);
  });

  it("replays the same seed + choices to the same cash", () => {
    const run = () => {
      let s = withActiveEvent(
        createInitialLifeState({ scenarioId: "ten_dollar_start", seed: 99 }),
      );
      s = applyLifeAction(s, {
        type: "choose",
        choiceId: "td_paid_task",
        requestId: "a",
      });
      const c2 = s.activeEvent!.choices[0]!;
      s = applyLifeAction(s, {
        type: "choose",
        choiceId: c2.id,
        requestId: "b",
      });
      return s.cashMinor;
    };
    expect(run()).toBe(run());
  });

  it("keeps Academy day concept separate — world day is only on LifeState.world", () => {
    const s = createInitialLifeState({ scenarioId: "new_professional", seed: 1 });
    expect(s.world.simulatedDay).toBe(1);
    expect(s.cashMinor).toBe(500_000);
  });
});

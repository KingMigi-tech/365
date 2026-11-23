import { cashFromLedger, createLedgerEntry, savingsFromLedger } from "./ledger";
import { pickActiveEvent } from "./events";
import {
  applyNarrativeChoice,
  processPendingStories,
  projectNarrativeEvent,
} from "./narrative/runtime";
import type {
  DayExplanation,
  LedgerEntry,
  LifeAction,
  LifeState,
  StoryChoice,
} from "./types";

function mulberry(seed: number) {
  let t = (seed >>> 0) + 0x9e3779b9;
  t = Math.imul(t ^ (t >>> 16), 0x85ebca6b);
  t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}

function bumpSkill(state: LifeState, key: keyof LifeState["player"]["skillLevels"], d: number) {
  const next = Math.max(0, Math.min(1, state.player.skillLevels[key] + d));
  return {
    ...state.player,
    skillLevels: { ...state.player.skillLevels, [key]: next },
  };
}

function refreshDerived(state: LifeState): LifeState {
  return {
    ...state,
    cashMinor: cashFromLedger(state.ledger),
    savingsMinor: savingsFromLedger(state.ledger),
  };
}

function appendUnique(ledger: LedgerEntry[], entry: LedgerEntry): LedgerEntry[] {
  if (ledger.some((e) => e.idempotencyKey === entry.idempotencyKey)) return ledger;
  return [...ledger, entry];
}

function applyIncome(state: LifeState, amount: number, memo: string, key: string): LifeState {
  if (amount <= 0) return state;
  const entry = createLedgerEntry({
    worldId: state.world.worldId,
    simulatedDay: state.world.simulatedDay,
    currency: "MGL",
    amountMinor: amount,
    debitAccountId: "income",
    creditAccountId: "cash",
    sourceActionId: key,
    idempotencyKey: `${state.world.worldId}:d${state.world.simulatedDay}:${key}`,
    category: "earned_income",
    memo,
  });
  return refreshDerived({ ...state, ledger: appendUnique(state.ledger, entry) });
}

function applyExpense(state: LifeState, amount: number, memo: string, key: string): LifeState {
  if (amount <= 0) return state;
  if (cashFromLedger(state.ledger) < amount) {
    throw new Error(
      `Not enough cash for “${memo}”. Available $${(cashFromLedger(state.ledger) / 100).toFixed(2)}; needed $${(amount / 100).toFixed(2)}.`,
    );
  }
  const entry = createLedgerEntry({
    worldId: state.world.worldId,
    simulatedDay: state.world.simulatedDay,
    currency: "MGL",
    amountMinor: amount,
    debitAccountId: "cash",
    creditAccountId: "expense",
    sourceActionId: key,
    idempotencyKey: `${state.world.worldId}:d${state.world.simulatedDay}:${key}`,
    category: "expense",
    memo,
  });
  return refreshDerived({ ...state, ledger: appendUnique(state.ledger, entry) });
}

function applySavingsTransfer(state: LifeState, amount: number, key: string): LifeState {
  if (amount <= 0) return state;
  if (cashFromLedger(state.ledger) < amount) {
    throw new Error("Not enough cash to move into savings.");
  }
  const entry = createLedgerEntry({
    worldId: state.world.worldId,
    simulatedDay: state.world.simulatedDay,
    currency: "MGL",
    amountMinor: amount,
    debitAccountId: "cash",
    creditAccountId: "savings",
    sourceActionId: key,
    idempotencyKey: `${state.world.worldId}:d${state.world.simulatedDay}:${key}`,
    category: "transfer_savings",
    memo: "Transfer to savings",
  });
  return refreshDerived({ ...state, ledger: appendUnique(state.ledger, entry) });
}

function effectsForChoice(state: LifeState, choice: StoryChoice): {
  state: LifeState;
  notes: string[];
} {
  let next = state;
  const notes: string[] = [];
  const id = choice.id;

  // Hours
  next = {
    ...next,
    player: {
      ...next.player,
      hoursAvailableToday: Math.max(0, next.player.hoursAvailableToday - choice.hoursCost),
    },
  };

  // Named economic effects (transparent, not RNG wealth)
  if (id === "td_paid_task") {
    next = applyIncome(next, 1_200, "Small paid task (fictional gross)", id);
    notes.push("Received $12.00 fictional income.");
  } else if (id === "td_second_gig") {
    next = applyIncome(next, 1_000, "Second gig", id);
    notes.push("Received $10.00 fictional income.");
  } else if (id === "td_micro_task") {
    next = applyIncome(next, 600, "Micro-task", id);
    notes.push("Received $6.00 fictional income.");
  } else if (id === "td_take_shift") {
    next = applyIncome(next, 1_800, "Café shift", id);
    next = { ...next, player: { ...next.player, employmentStatus: "gig" } };
    notes.push("Received $18.00 fictional wages.");
  } else if (id === "td_decline_shift") {
    next = applyIncome(next, 800, "Freelance substitute", id);
    notes.push("Received $8.00 fictional freelance pay.");
  } else if (id === "td_earn_errand") {
    next = applyIncome(next, 900, "Errand pay", id);
    notes.push("Received $9.00.");
  } else if (id.startsWith("quiet_earn_")) {
    next = applyIncome(next, 500, "Short gig", id);
    notes.push("Received $5.00.");
  } else if (id === "np_walk_save") {
    next = applyIncome(next, 400, "Fare not spent (illustrative keep)", id);
    notes.push("Kept about $4.00 vs a typical fare day (teaching simplification).");
  }

  // Expenses / savings
  if (choice.costMinor > 0) {
    if (id === "np_save_50" || id === "np_save_100" || id === "td_save_toward") {
      next = applySavingsTransfer(next, choice.costMinor, id);
      notes.push(`Moved $${(choice.costMinor / 100).toFixed(2)} into savings.`);
    } else {
      next = applyExpense(next, choice.costMinor, choice.label, id);
      notes.push(`Spent $${(choice.costMinor / 100).toFixed(2)}.`);
    }
  }

  // Skills
  if (id.includes("learn") || id.includes("study") || id.includes("practise") || id.includes("tax_lesson")) {
    next = { ...next, player: bumpSkill(next, "literacy", 0.05) };
    notes.push("Literacy skill edged up.");
  }
  if (id.includes("gig") || id.includes("shift") || id.includes("task") || id.includes("errand")) {
    next = { ...next, player: bumpSkill(next, "labour", 0.04) };
  }
  if (id.includes("inventory") || id.includes("biz")) {
    next = { ...next, player: bumpSkill(next, "enterprise", 0.05) };
  }

  if (choice.hoursCost > 0) {
    notes.push(`Used ${choice.hoursCost} hour(s) of today’s available time.`);
  }

  return { state: next, notes };
}

function ensureEvent(state: LifeState): LifeState {
  let next = processPendingStories(state);
  if (next.activeEvent) return next;
  if (next.narrative.activeStoryId) {
    return { ...next, activeEvent: projectNarrativeEvent(next) };
  }
  if (next.world.scenarioId === "connected_lives") {
    next = processPendingStories(next);
    if (next.narrative.activeStoryId) {
      return { ...next, activeEvent: projectNarrativeEvent(next) };
    }
  }
  return { ...next, activeEvent: pickActiveEvent(next) };
}

/**
 * Authoritative life step. Idempotent on requestId.
 * World day advances only via this function — never on page load.
 */
export function applyLifeAction(state: LifeState, action: LifeAction): LifeState {
  if (state.appliedRequestIds.includes(action.requestId)) {
    return state;
  }

  let next = ensureEvent(state);

  if (action.type === "choose") {
    const event = next.activeEvent;
    if (!event) throw new Error("No active event to choose from.");
    const choice = event.choices.find((c) => c.id === action.choiceId);
    if (!choice) throw new Error("Unknown choice.");
    if (choice.hoursCost > next.player.hoursAvailableToday) {
      throw new Error("Not enough hours left today for that choice.");
    }

    let notes: string[] = [];
    if (next.narrative.activeStoryId) {
      const narrated = applyNarrativeChoice(next, action.choiceId, action.requestId);
      next = narrated.state;
      notes = narrated.notes;
    } else {
      const applied = effectsForChoice(next, choice);
      next = applied.state;
      notes = applied.notes;
    }

    const explanation: DayExplanation = {
      headline: `You chose: ${choice.label}`,
      details: [
        ...notes,
        `Cash now $${(cashFromLedger(next.ledger) / 100).toFixed(2)}; savings $${(savingsFromLedger(next.ledger) / 100).toFixed(2)}; debt $${(next.player.debtMinor / 100).toFixed(2)}.`,
        "Outcome reflects what was knowable at decision time plus this tick’s rules — not a hidden punishment.",
        event.educationalObjective,
      ],
      academyHint: "Open the Academy when you want a structured lesson; world day stays put until you continue.",
    };

    next = {
      ...next,
      history: [
        ...next.history,
        { day: next.world.simulatedDay, choiceId: choice.id, eventId: event.eventId },
      ],
      lastExplanation: explanation,
      activeEvent: null,
      appliedRequestIds: [...next.appliedRequestIds, action.requestId],
    };

    // Advance one world day after a committed choice
    return tickWorldDay(next, `${action.requestId}:tick`);
  }

  // continue_day without a fresh choice — still advances one day (rest)
  next = {
    ...next,
    lastExplanation: {
      headline: "You continued the day",
      details: [
        "No new earning choice recorded.",
        "Simulated time moves forward only because you pressed Continue.",
      ],
    },
    activeEvent: null,
    appliedRequestIds: [...next.appliedRequestIds, action.requestId],
  };
  return tickWorldDay(next, `${action.requestId}:tick`);
}

function tickWorldDay(state: LifeState, tickRequestId: string): LifeState {
  if (state.appliedRequestIds.includes(tickRequestId)) return state;

  const nextDay = state.world.simulatedDay + 1;
  // Mild macro drift — deterministic, documented, tiny.
  const r = mulberry(state.world.seed + nextDay * 997);
  const fuel = state.world.economicIndicators.fuelPriceIndex + (r > 0.85 ? 1 : r < 0.08 ? -1 : 0);

  let next: LifeState = {
    ...state,
    world: {
      ...state.world,
      simulatedDay: nextDay,
      economicIndicators: {
        ...state.world.economicIndicators,
        fuelPriceIndex: Math.max(80, Math.min(140, fuel)),
      },
    },
    player: {
      ...state.player,
      hoursAvailableToday: 8,
    },
    appliedRequestIds: [...state.appliedRequestIds, tickRequestId],
  };

  next = refreshDerived(next);
  next = processPendingStories(next);
  if (next.narrative.activeStoryId) {
    next = { ...next, activeEvent: projectNarrativeEvent(next) };
  } else {
    next = { ...next, activeEvent: pickActiveEvent(next) };
  }
  return next;
}

/** Bind event for freshly created or resumed states. */
export function withActiveEvent(state: LifeState): LifeState {
  return ensureEvent(refreshDerived(state));
}

import type { ActiveEvent, LifeState, ScenarioId } from "./types";

/** Curated Day-1..N events — eligibility uses simulated day + scenario + prior choices. */
export function pickActiveEvent(state: LifeState): ActiveEvent | null {
  const day = state.world.simulatedDay;
  const scenario = state.world.scenarioId;
  const chose = new Set(state.history.map((h) => h.choiceId));

  if (day === 1) return day1Event(scenario);
  if (day === 2) return day2Event(scenario, chose);
  if (day === 3) return day3Event(scenario, chose);
  if (day === state.player.nextBillDay) return billEvent(state);
  if (day === 5 && scenario === "ten_dollar_start") return microOpportunityEvent();
  return quietDayEvent(day);
}

function day1Event(scenario: ScenarioId): ActiveEvent {
  if (scenario === "new_professional") {
    return {
      eventId: "np_day1_orientation",
      title: "First week on the job",
      body: "You have a salaried role in a fictional city. Today you can review your payslip concepts, set a tiny savings transfer, or rest and plan your week.",
      educationalObjective: "Gross vs net pay; emergency buffer before investing.",
      choices: [
        {
          id: "np_study_payslip",
          label: "Study how a payslip works (2h)",
          summary: "No cash change now — builds literacy for tax withholding later.",
          costMinor: 0,
          hoursCost: 2,
          riskNote: "You forgo a side gig today.",
        },
        {
          id: "np_save_50",
          label: "Move $50 to savings",
          summary: "Builds a buffer. Money leaves spendable cash.",
          costMinor: 5_000,
          hoursCost: 0,
          riskNote: "Less liquid cash for surprises this week.",
        },
        {
          id: "np_rest",
          label: "Rest and map your bills",
          summary: "Preserve energy; no earnings today.",
          costMinor: 0,
          hoursCost: 1,
          riskNote: "Slow start — fine if intentional.",
        },
      ],
    };
  }

  return {
    eventId: "td_day1_first_choice",
    title: "You have $10 and a long day ahead",
    body: "In a fictional neighbourhood, you need breathing room. Three paths open: learn a skill, take a small paid task, or hunt for steady work.",
    educationalObjective: "Opportunity cost of time; income vs skill investment.",
    choices: [
      {
        id: "td_learn_skill",
        label: "Learn a basic skill (3h)",
        summary: "No pay today. Raises future gig odds.",
        costMinor: 0,
        hoursCost: 3,
        riskNote: "Cash stays thin tonight.",
      },
      {
        id: "td_paid_task",
        label: "Do a small paid task (+$12)",
        summary: "Earn $12 gross fictional pay for 4 hours.",
        costMinor: 0,
        hoursCost: 4,
        riskNote: "Tiring; still below a living wage — educational only.",
      },
      {
        id: "td_job_hunt",
        label: "Look for employment (2h)",
        summary: "No pay today; may unlock a shift tomorrow.",
        costMinor: 0,
        hoursCost: 2,
        riskNote: "Nothing guaranteed.",
      },
    ],
  };
}

function day2Event(scenario: ScenarioId, chose: Set<string>): ActiveEvent {
  if (scenario === "new_professional") {
    return {
      eventId: "np_day2_commute",
      title: "Commute vs lunch",
      body: "Transport costs tug at your first paycheck. You can pack food, buy lunch, or walk longer to save fare.",
      educationalObjective: "Needs vs wants; fixed vs flexible spending.",
      choices: [
        {
          id: "np_pack_lunch",
          label: "Pack lunch (−$3 supplies)",
          summary: "Small spend, larger savings vs eating out.",
          costMinor: 300,
          hoursCost: 0,
          riskNote: "Requires planning time.",
        },
        {
          id: "np_buy_lunch",
          label: "Buy lunch (−$12)",
          summary: "Convenient, costs more.",
          costMinor: 1_200,
          hoursCost: 0,
          riskNote: "Habits compound.",
        },
        {
          id: "np_walk_save",
          label: "Walk and skip fare (+$4 saved vs usual)",
          summary: "No cash out; you keep more than a typical commute day.",
          costMinor: 0,
          hoursCost: 1,
          riskNote: "Uses energy/hours.",
        },
      ],
    };
  }

  if (chose.has("td_paid_task")) {
    return {
      eventId: "td_day2_after_gig",
      title: "After the paid task",
      body: "You earned yesterday. A neighbour offers another gig, a cheap meal deal tempts you, or you can rest.",
      educationalObjective: "Cash on hand vs committed spending.",
      choices: [
        {
          id: "td_second_gig",
          label: "Take another gig (+$10)",
          summary: "More cash, 4 more hours.",
          costMinor: 0,
          hoursCost: 4,
          riskNote: "Fatigue risk in a fuller sim later.",
        },
        {
          id: "td_cheap_meal",
          label: "Buy a cheap meal (−$4)",
          summary: "A need — food — with a clear cost.",
          costMinor: 400,
          hoursCost: 0,
          riskNote: "Necessary spend, still track it.",
        },
        {
          id: "td_rest_day2",
          label: "Rest and journal",
          summary: "No cash change.",
          costMinor: 0,
          hoursCost: 2,
          riskNote: "Opportunity cost of not earning.",
        },
      ],
    };
  }

  return {
    eventId: "td_day2_search",
    title: "Still building a foothold",
    body: "No salary yet. You can practise the skill, take a micro-task, or ask about a morning shift.",
    educationalObjective: "Multiple income paths; no single “correct” route.",
    choices: [
      {
        id: "td_practise_skill",
        label: "Practise the skill (3h)",
        summary: "Builds labour skill.",
        costMinor: 0,
        hoursCost: 3,
        riskNote: "Still unpaid today.",
      },
      {
        id: "td_micro_task",
        label: "Micro-task (+$6)",
        summary: "Small cash inflow.",
        costMinor: 0,
        hoursCost: 2,
        riskNote: "Low pay, flexible.",
      },
      {
        id: "td_ask_shift",
        label: "Ask about a shift",
        summary: "May unlock Day 3 employment path.",
        costMinor: 0,
        hoursCost: 2,
        riskNote: "Uncertain outcome.",
      },
    ],
  };
}

function day3Event(scenario: ScenarioId, chose: Set<string>): ActiveEvent {
  if (scenario === "new_professional") {
    return {
      eventId: "np_day3_buffer",
      title: "Payday eve",
      body: "Rent is nearly due. You can park more in savings, preview a fictional tax withholding lesson, or keep cash liquid.",
      educationalObjective: "Liquidity vs reserves before obligations hit.",
      choices: [
        {
          id: "np_save_100",
          label: "Save $100 more",
          summary: "Strengthens buffer; reduces cash.",
          costMinor: 10_000,
          hoursCost: 0,
          riskNote: "Less cash for rent timing mistakes.",
        },
        {
          id: "np_tax_lesson",
          label: "Open a tax-withholding explainer (2h)",
          summary: "Learning only — no cash move.",
          costMinor: 0,
          hoursCost: 2,
          riskNote: "Uses time.",
        },
        {
          id: "np_keep_liquid",
          label: "Keep cash liquid",
          summary: "No transfer.",
          costMinor: 0,
          hoursCost: 0,
          riskNote: "Temptation to overspend.",
        },
      ],
    };
  }

  const employedPath = chose.has("td_ask_shift") || chose.has("td_job_hunt");
  return {
    eventId: "td_day3_pressure",
    title: employedPath ? "A morning shift appears" : "Needs press in",
    body: employedPath
      ? "A café offers a short shift. Or you can freelancing-hunt or stretch your remaining cash carefully."
      : "Food and transport nibble at your balance. Choose carefully — this is about runway, not moral worth.",
    educationalObjective: "Runway = liquid cash ÷ near-term needs.",
    choices: employedPath
      ? [
          {
            id: "td_take_shift",
            label: "Work the shift (+$18)",
            summary: "Earn; 5 hours.",
            costMinor: 0,
            hoursCost: 5,
            riskNote: "Physical work.",
          },
          {
            id: "td_decline_shift",
            label: "Decline and freelance (+$8)",
            summary: "Smaller pay, more flexibility.",
            costMinor: 0,
            hoursCost: 3,
            riskNote: "Less certain hours later.",
          },
          {
            id: "td_stretch_cash",
            label: "Stretch cash (no spend)",
            summary: "Conserve.",
            costMinor: 0,
            hoursCost: 1,
            riskNote: "Hunger/energy not fully modelled in v1.",
          },
        ]
      : [
          {
            id: "td_buy_staples",
            label: "Buy staples (−$5)",
            summary: "A need.",
            costMinor: 500,
            hoursCost: 0,
            riskNote: "Necessary.",
          },
          {
            id: "td_earn_errand",
            label: "Run an errand (+$9)",
            summary: "Earn before spending.",
            costMinor: 0,
            hoursCost: 3,
            riskNote: "Time trade-off.",
          },
          {
            id: "td_skip_nonessential",
            label: "Skip non-essentials",
            summary: "No cash change.",
            costMinor: 0,
            hoursCost: 0,
            riskNote: "Discipline without self-blame.",
          },
        ],
  };
}

function billEvent(state: LifeState): ActiveEvent {
  const due = state.player.nextBillAmountMinor;
  return {
    eventId: `bill_${state.world.simulatedDay}`,
    title: "A bill is due",
    body: `${state.player.nextBillLabel} costs $${(due / 100).toFixed(2)} today. Pay from cash, or if short, see the educational recovery choice.`,
    educationalObjective: "Committed obligations vs discretionary cash.",
    choices: [
      {
        id: "pay_bill",
        label: `Pay bill (−$${(due / 100).toFixed(2)})`,
        summary: "Clears the obligation for this chapter.",
        costMinor: due,
        hoursCost: 0,
        riskNote: "Must have cash — otherwise rejected with explanation.",
      },
      {
        id: "partial_defer_learn",
        label: "Review options (no payment yet)",
        summary: "Educational pause — bill remains due next tick in fuller chapters; v1 reminds you.",
        costMinor: 0,
        hoursCost: 1,
        riskNote: "Avoiding payment increases pressure — shown transparently.",
      },
    ],
  };
}

function microOpportunityEvent(): ActiveEvent {
  return {
    eventId: "td_micro_business_seed",
    title: "A micro-opportunity",
    body: "Someone offers $7 of supplies to try a tiny resale idea. You can buy in, save toward it, or stay on wages/gigs.",
    educationalObjective: "Unit economics sketch; inventory is not free profit.",
    choices: [
      {
        id: "td_buy_inventory",
        label: "Buy supplies (−$7)",
        summary: "Starts a stub enterprise flag for later chapters.",
        costMinor: 700,
        hoursCost: 1,
        riskNote: "Capital at risk; sales not guaranteed.",
      },
      {
        id: "td_save_toward",
        label: "Park $3 in savings toward it",
        summary: "Slow path.",
        costMinor: 300,
        hoursCost: 0,
        riskNote: "Opportunity may pass.",
      },
      {
        id: "td_decline_biz",
        label: "Decline for now",
        summary: "Valid path.",
        costMinor: 0,
        hoursCost: 0,
        riskNote: "None — Wait can be wise.",
      },
    ],
  };
}

function quietDayEvent(day: number): ActiveEvent {
  return {
    eventId: `quiet_${day}`,
    title: `World day ${day}`,
    body: "A quieter day in the fictional city. You can earn a little, study, or rest. The world stays alive without forcing a trade.",
    educationalObjective: "Rest and study are legitimate financial strategies.",
    choices: [
      {
        id: `quiet_earn_${day}`,
        label: "Short gig (+$5)",
        summary: "Small inflow.",
        costMinor: 0,
        hoursCost: 2,
        riskNote: "Time cost.",
      },
      {
        id: `quiet_study_${day}`,
        label: "Study (2h)",
        summary: "Skill up.",
        costMinor: 0,
        hoursCost: 2,
        riskNote: "No pay today.",
      },
      {
        id: `quiet_rest_${day}`,
        label: "Rest",
        summary: "Recover hours.",
        costMinor: 0,
        hoursCost: 0,
        riskNote: "None.",
      },
    ],
  };
}

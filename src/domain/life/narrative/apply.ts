import { cashFromLedger, createLedgerEntry, savingsFromLedger } from "../ledger";
import type { LedgerEntry, LifeState } from "../types";
import type { NarrativeEffect } from "./schema";

function appendUnique(ledger: LedgerEntry[], entry: LedgerEntry): LedgerEntry[] {
  if (ledger.some((e) => e.idempotencyKey === entry.idempotencyKey)) return ledger;
  return [...ledger, entry];
}

function refresh(state: LifeState): LifeState {
  return {
    ...state,
    cashMinor: cashFromLedger(state.ledger),
    savingsMinor: savingsFromLedger(state.ledger),
  };
}

export function applyNarrativeEffects(
  state: LifeState,
  effects: NarrativeEffect[],
  requestKey: string,
): { state: LifeState; notes: string[] } {
  let next = state;
  const notes: string[] = [];
  let i = 0;

  for (const fx of effects) {
    const key = `${requestKey}:fx${i++}`;
    switch (fx.type) {
      case "ledger": {
        if (fx.amountMinor === 0) break;
        if (fx.amountMinor > 0) {
          const entry = createLedgerEntry({
            worldId: next.world.worldId,
            simulatedDay: next.world.simulatedDay,
            currency: "MGL",
            amountMinor: fx.amountMinor,
            debitAccountId: fx.asDebtDraw ? "equity" : "income",
            creditAccountId: "cash",
            sourceActionId: key,
            idempotencyKey: `${next.world.worldId}:d${next.world.simulatedDay}:${key}`,
            category: fx.asDebtDraw ? "debt_draw" : fx.category,
            memo: fx.memo,
          });
          next = refresh({ ...next, ledger: appendUnique(next.ledger, entry) });
          if (fx.asDebtDraw) {
            next = {
              ...next,
              player: { ...next.player, debtMinor: next.player.debtMinor + fx.amountMinor },
            };
            notes.push(`Borrowed $${(fx.amountMinor / 100).toFixed(2)} (debt rises).`);
          } else {
            notes.push(`+$${(fx.amountMinor / 100).toFixed(2)} — ${fx.memo}`);
          }
        } else {
          const cost = -fx.amountMinor;
          if (cashFromLedger(next.ledger) < cost) {
            throw new Error(
              `Not enough cash for “${fx.memo}”. Need $${(cost / 100).toFixed(2)}; have $${(cashFromLedger(next.ledger) / 100).toFixed(2)}.`,
            );
          }
          const entry = createLedgerEntry({
            worldId: next.world.worldId,
            simulatedDay: next.world.simulatedDay,
            currency: "MGL",
            amountMinor: cost,
            debitAccountId: "cash",
            creditAccountId: "expense",
            sourceActionId: key,
            idempotencyKey: `${next.world.worldId}:d${next.world.simulatedDay}:${key}`,
            category: fx.asDebtRepay ? "debt_repay" : fx.category,
            memo: fx.memo,
          });
          next = refresh({ ...next, ledger: appendUnique(next.ledger, entry) });
          if (fx.asDebtRepay) {
            next = {
              ...next,
              player: {
                ...next.player,
                debtMinor: Math.max(0, next.player.debtMinor - cost),
              },
            };
            notes.push(`Repaid $${(cost / 100).toFixed(2)} toward debt.`);
          } else {
            notes.push(`−$${(cost / 100).toFixed(2)} — ${fx.memo}`);
          }
        }
        break;
      }
      case "savings_transfer": {
        const amount = fx.amountMinor;
        if (amount <= 0) break;
        if (cashFromLedger(next.ledger) < amount) {
          throw new Error("Not enough cash to move into savings.");
        }
        const entry = createLedgerEntry({
          worldId: next.world.worldId,
          simulatedDay: next.world.simulatedDay,
          currency: "MGL",
          amountMinor: amount,
          debitAccountId: "cash",
          creditAccountId: "savings",
          sourceActionId: key,
          idempotencyKey: `${next.world.worldId}:d${next.world.simulatedDay}:${key}`,
          category: "transfer_savings",
          memo: "Transfer to savings",
        });
        next = refresh({ ...next, ledger: appendUnique(next.ledger, entry) });
        notes.push(`Moved $${(amount / 100).toFixed(2)} to savings.`);
        break;
      }
      case "skill": {
        const cur = next.player.skillLevels[fx.skill];
        const v = Math.max(0, Math.min(1, cur + fx.delta));
        next = {
          ...next,
          player: {
            ...next.player,
            skillLevels: { ...next.player.skillLevels, [fx.skill]: v },
          },
        };
        notes.push(`Skill ${fx.skill} → ${(v * 100).toFixed(0)}%.`);
        break;
      }
      case "flag": {
        next = {
          ...next,
          player: {
            ...next.player,
            storyFlags: { ...next.player.storyFlags, [fx.key]: fx.value },
          },
        };
        break;
      }
      case "clear_flag": {
        const { [fx.key]: _removed, ...rest } = next.player.storyFlags;
        void _removed;
        next = { ...next, player: { ...next.player, storyFlags: rest } };
        break;
      }
      case "employment": {
        next = { ...next, player: { ...next.player, employmentStatus: fx.status } };
        notes.push(`Employment: ${fx.status}.`);
        break;
      }
      case "hours": {
        next = {
          ...next,
          player: {
            ...next.player,
            hoursAvailableToday: Math.max(0, next.player.hoursAvailableToday + fx.delta),
          },
        };
        break;
      }
      case "energy": {
        next = {
          ...next,
          player: {
            ...next.player,
            energy: Math.max(0, Math.min(100, next.player.energy + fx.delta)),
          },
        };
        break;
      }
      case "reputation": {
        next = {
          ...next,
          player: {
            ...next.player,
            reputation: Math.max(0, Math.min(100, next.player.reputation + fx.delta)),
          },
        };
        break;
      }
      case "monthly_income": {
        next = {
          ...next,
          player: { ...next.player, monthlyIncomeMinor: Math.max(0, fx.amountMinor) },
        };
        notes.push(`Monthly income set to $${(fx.amountMinor / 100).toFixed(2)}.`);
        break;
      }
      case "monthly_expenses": {
        next = {
          ...next,
          player: { ...next.player, monthlyExpensesMinor: Math.max(0, fx.amountMinor) },
        };
        notes.push(`Monthly expenses set to $${(fx.amountMinor / 100).toFixed(2)}.`);
        break;
      }
      case "business": {
        const owned = new Set(next.player.ownedBusinesses);
        if (fx.action === "add") owned.add(fx.id);
        else owned.delete(fx.id);
        next = {
          ...next,
          player: { ...next.player, ownedBusinesses: [...owned] },
        };
        notes.push(fx.action === "add" ? `Business started: ${fx.id}.` : `Business closed: ${fx.id}.`);
        break;
      }
      case "schedule_story": {
        const unlockDay = next.world.simulatedDay + fx.afterDays;
        const pending = [
          ...next.narrative.pending.filter((p) => p.storyId !== fx.storyId),
          { storyId: fx.storyId, unlockDay },
        ];
        next = { ...next, narrative: { ...next.narrative, pending } };
        notes.push(`A follow-up may appear around day ${unlockDay}.`);
        break;
      }
      case "complete_story": {
        if (!next.player.completedStories.includes(fx.storyId)) {
          next = {
            ...next,
            player: {
              ...next.player,
              completedStories: [...next.player.completedStories, fx.storyId],
            },
          };
        }
        break;
      }
      case "set_bill": {
        next = {
          ...next,
          player: {
            ...next.player,
            nextBillDay: next.world.simulatedDay + fx.dayOffset,
            nextBillAmountMinor: fx.amountMinor,
            nextBillLabel: fx.label,
          },
        };
        notes.push(`Next bill: ${fx.label} on day ${next.world.simulatedDay + fx.dayOffset}.`);
        break;
      }
      default:
        break;
    }
  }

  return { state: next, notes };
}

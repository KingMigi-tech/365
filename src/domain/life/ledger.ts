import type { AccountId, CurrencyCode, LedgerEntry, MoneyMinor } from "./types";

export function assertMoneyMinor(n: number): asserts n is MoneyMinor {
  if (!Number.isInteger(n)) {
    throw new Error("Money must be integer minor units (cents).");
  }
}

/** Double-entry style posting that moves value between accounts. */
export function createLedgerEntry(args: {
  worldId: string;
  simulatedDay: number;
  currency: CurrencyCode;
  amountMinor: MoneyMinor;
  debitAccountId: AccountId;
  creditAccountId: AccountId;
  sourceActionId: string;
  idempotencyKey: string;
  category: string;
  memo: string;
  id?: string;
}): LedgerEntry {
  assertMoneyMinor(args.amountMinor);
  if (args.amountMinor < 0) {
    throw new Error("Ledger amountMinor must be non-negative; direction is via debit/credit.");
  }
  return {
    id: args.id ?? `le_${args.idempotencyKey}`,
    worldId: args.worldId,
    simulatedDay: args.simulatedDay,
    currency: args.currency,
    amountMinor: args.amountMinor,
    debitAccountId: args.debitAccountId,
    creditAccountId: args.creditAccountId,
    sourceActionId: args.sourceActionId,
    idempotencyKey: args.idempotencyKey,
    category: args.category,
    memo: args.memo,
  };
}

/** Cash balance = sum of credits to cash − debits from cash. */
export function cashFromLedger(ledger: LedgerEntry[]): MoneyMinor {
  let cash = 0;
  for (const e of ledger) {
    if (e.debitAccountId === "cash") cash -= e.amountMinor;
    if (e.creditAccountId === "cash") cash += e.amountMinor;
  }
  assertMoneyMinor(cash);
  return cash;
}

export function savingsFromLedger(ledger: LedgerEntry[]): MoneyMinor {
  let sav = 0;
  for (const e of ledger) {
    if (e.debitAccountId === "savings") sav -= e.amountMinor;
    if (e.creditAccountId === "savings") sav += e.amountMinor;
  }
  assertMoneyMinor(sav);
  return sav;
}

export function formatMoneyMinor(minor: MoneyMinor, currency: CurrencyCode = "MGL") {
  const sign = minor < 0 ? "-" : "";
  const abs = Math.abs(minor);
  const dollars = (abs / 100).toFixed(2);
  return `${sign}$${dollars} ${currency}`;
}

export function netWorthPreview(cash: MoneyMinor, savings: MoneyMinor): MoneyMinor {
  return cash + savings;
}

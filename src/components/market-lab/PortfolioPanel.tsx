import { equityCents, formatMoney } from "@/lib/market-lab/engine";
import type { MarketLabState } from "@/lib/market-lab/types";

export function PortfolioPanel({ state }: { state: MarketLabState }) {
  const equity = equityCents(state);
  const last = state.candles[state.revealedSession]?.closeCents ?? 0;
  const unrealized = state.portfolio.shares * last;
  return (
    <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 text-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--teal)]">
        Virtual portfolio
      </p>
      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
        <div>
          <dt className="text-[var(--ink-soft)]">Cash</dt>
          <dd className="font-semibold">{formatMoney(state.portfolio.cashCents)}</dd>
        </div>
        <div>
          <dt className="text-[var(--ink-soft)]">Shares (MGL)</dt>
          <dd className="font-semibold">{state.portfolio.shares}</dd>
        </div>
        <div>
          <dt className="text-[var(--ink-soft)]">Holdings at last close (unrealized mark)</dt>
          <dd className="font-semibold">{formatMoney(unrealized)}</dd>
        </div>
        <div>
          <dt className="text-[var(--ink-soft)]">Equity (cash + holdings)</dt>
          <dd className="font-semibold">{formatMoney(equity)}</dd>
        </div>
        <div>
          <dt className="text-[var(--ink-soft)]">Realized P&amp;L (illustrative)</dt>
          <dd className="font-semibold">{formatMoney(state.portfolio.realizedPnlCents)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-[var(--ink-soft)]">
        All figures are virtual. Unrealized marks use the last visible close only.
      </p>
    </section>
  );
}

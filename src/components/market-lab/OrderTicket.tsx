"use client";

import { useState } from "react";
import { askBidFromMid, formatMoney, placeOrder } from "@/lib/market-lab/engine";
import { updateLabState } from "@/lib/market-lab/scenario-store";
import type { MarketLabState } from "@/lib/market-lab/types";

export function OrderTicket({ state, unlocked }: { state: MarketLabState; unlocked: boolean }) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [type, setType] = useState<"market" | "limit">("market");
  const [qty, setQty] = useState(1);
  const [limit, setLimit] = useState(100);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!unlocked) {
    return (
      <section className="rounded-3xl border border-dashed border-[var(--border)] p-4 text-sm text-[var(--ink-soft)]">
        Guided orders unlock after candle and order-basics mastery (Day 6+ and skill checks). Wait
        remains a full-credit choice in Explorer mode.
      </section>
    );
  }

  const mid = state.candles[state.revealedSession]?.closeCents ?? state.meta.startingPriceCents;
  const { bidCents, askCents } = askBidFromMid(mid);
  const previewPx = type === "market" ? (side === "buy" ? askCents : bidCents) : Math.round(limit * 100);
  const notional = previewPx * qty;

  return (
    <section className="rounded-3xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--cyan)]">
        Guided order (virtual)
      </p>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">
        Market orders fill at the <strong className="text-[var(--ink)]">next</strong> session open
        quote (illustrative spread/fees). No look-ahead on this session’s high/low/close.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={`rounded-full px-3 py-1.5 text-xs ${side === "buy" ? "bg-[var(--lime)] text-[var(--lime-ink)]" : "border border-[var(--border)]"}`}
          onClick={() => setSide("buy")}
        >
          Buy
        </button>
        <button
          type="button"
          className={`rounded-full px-3 py-1.5 text-xs ${side === "sell" ? "bg-[var(--lime)] text-[var(--lime-ink)]" : "border border-[var(--border)]"}`}
          onClick={() => setSide("sell")}
        >
          Sell
        </button>
        <button
          type="button"
          className={`rounded-full px-3 py-1.5 text-xs ${type === "market" ? "bg-[var(--ink)] text-[var(--lime)]" : "border border-[var(--border)]"}`}
          onClick={() => setType("market")}
        >
          Market
        </button>
        <button
          type="button"
          className={`rounded-full px-3 py-1.5 text-xs ${type === "limit" ? "bg-[var(--ink)] text-[var(--lime)]" : "border border-[var(--border)]"}`}
          onClick={() => setType("limit")}
        >
          Limit
        </button>
      </div>
      <label className="mt-3 block text-sm">
        Quantity
        <input
          type="number"
          min={1}
          step={1}
          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
        />
      </label>
      {type === "limit" ? (
        <label className="mt-3 block text-sm">
          Limit price ($)
          <input
            type="number"
            min={1}
            step={0.01}
            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
          />
        </label>
      ) : null}
      <label className="mt-3 block text-sm">
        Trade plan reason
        <textarea
          className="mt-1 min-h-20 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="What risk are you taking, and why?"
        />
      </label>
      <p className="mt-2 text-xs text-[var(--ink-soft)]">
        Preview notional ≈ {formatMoney(notional)} at {formatMoney(previewPx)} (illustrative). Bid{" "}
        {formatMoney(bidCents)} / Ask {formatMoney(askCents)} from last mid.
      </p>
      {error ? (
        <p className="mt-2 text-sm text-[var(--danger)]" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className="mt-3 rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)]"
        onClick={() => {
          try {
            updateLabState((s) =>
              placeOrder(s, {
                side,
                type,
                quantity: qty,
                limitPriceCents: type === "limit" ? Math.round(limit * 100) : undefined,
                reason,
              }),
            );
            setError(null);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Order failed");
          }
        }}
      >
        Queue virtual order
      </button>
      <ul className="mt-4 space-y-2 text-xs">
        {state.orders.slice(-5).reverse().map((o) => (
          <li key={o.id} className="rounded-xl border border-[var(--border)] px-2 py-1">
            {o.side} {o.type} ×{o.quantity} — {o.status}
            {o.rejectReason ? ` (${o.rejectReason})` : ""}
            {o.fillPriceCents != null ? ` @ ${formatMoney(o.fillPriceCents)}` : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}

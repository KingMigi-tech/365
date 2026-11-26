import {
  CURATED_NEWS,
  DEFAULT_SCENARIO,
  DEFAULT_SESSION_COUNT,
  FEE_BPS,
  INTRADAY_STEPS,
  MIN_PRICE_CENTS,
  REGIME_SWITCH_CHANCE,
  SLIPPAGE_BPS,
  SPREAD_BPS,
} from "./fixtures";
import { createRng, fatTail, gaussian } from "./rng";
import type {
  Candle,
  Fill,
  MarketLabState,
  NewsEvent,
  Portfolio,
  Regime,
  ScenarioMeta,
  SessionDecision,
  StructureTag,
  TradeBias,
  VirtualOrder,
} from "./types";
import { ENGINE_VERSION } from "./types";

const REGIME_PARAMS: Record<
  Regime,
  { drift: number; baseVol: number; meanReversion: number; momentum: number }
> = {
  // Stronger regime contrast so learners can *see* trends vs chop.
  bull: { drift: 0.0024, baseVol: 0.011, meanReversion: 0.04, momentum: 0.22 },
  bear: { drift: -0.0024, baseVol: 0.013, meanReversion: 0.04, momentum: 0.22 },
  range: { drift: 0, baseVol: 0.008, meanReversion: 0.32, momentum: 0.05 },
  volatile: { drift: 0, baseVol: 0.032, meanReversion: 0.06, momentum: 0.1 },
};

function clampPrice(cents: number) {
  return Math.max(MIN_PRICE_CENTS, Math.round(cents));
}

function pickNextRegime(rng: () => number, current: Regime): Regime {
  if (rng() > REGIME_SWITCH_CHANCE) return current;
  const all: Regime[] = ["bull", "bear", "range", "volatile"];
  const others = all.filter((r) => r !== current);
  return others[Math.floor(rng() * others.length)]!;
}

function sessionLabel(session: number) {
  return `S${session + 1}`;
}

function enforceOhlc(
  openCents: number,
  highCents: number,
  lowCents: number,
  closeCents: number,
  path: { t: number; priceCents: number }[],
): Pick<Candle, "openCents" | "highCents" | "lowCents" | "closeCents"> {
  const prices = path.map((p) => p.priceCents);
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const open = prices[0]!;
  const close = prices[prices.length - 1]!;
  if (!(low <= Math.min(open, close) && Math.max(open, close) <= high && open > 0)) {
    throw new Error("OHLC invariant broken on synthetic path");
  }
  // Prefer path-derived OHLC (truthful); ignore mismatched args.
  void openCents;
  void highCents;
  void lowCents;
  void closeCents;
  return { openCents: open, highCents: high, lowCents: low, closeCents: close };
}

export function generateScenario(
  meta: ScenarioMeta = DEFAULT_SCENARIO,
  sessionCount = DEFAULT_SESSION_COUNT,
): Pick<MarketLabState, "candles" | "news" | "regimes" | "meta"> {
  if (meta.engineVersion !== ENGINE_VERSION) {
    // Still generate, but callers should treat as non-replay-compatible.
  }
  const rng = createRng(meta.seed);
  // Bias start toward a clear regime so first lessons aren't pure noise.
  const startBag = [
    "bull",
    "bull",
    "bear",
    "bear",
    "range",
    "range",
    "volatile",
  ] as Regime[];
  let regime: Regime = startBag[Math.floor(rng() * startBag.length)]!;
  let prevClose = meta.startingPriceCents;
  let prevVol = REGIME_PARAMS[regime].baseVol;
  let prevReturn = 0;
  let prevRange = 0;
  let anchor = prevClose; // slowly moving mean for range days
  const candles: Candle[] = [];
  const news: NewsEvent[] = [];
  const regimes: Regime[] = [];

  for (let session = 0; session < sessionCount; session++) {
    regime = session === 0 ? regime : pickNextRegime(rng, regime);
    regimes.push(regime);
    const params = REGIME_PARAMS[regime];

    // GARCH-ish clustering — large moves raise next-session vol.
    const vol = Math.min(
      0.09,
      Math.max(
        0.0045,
        0.62 * prevVol +
          0.28 * params.baseVol +
          0.22 * Math.abs(prevReturn) +
          0.08 * prevRange,
      ),
    );

    // Opening gap: drift + noise; news can widen but never dictate alone.
    let gap = params.drift * 0.55 + gaussian(rng) * vol * 0.45;
    if (rng() < 0.26) {
      const template = CURATED_NEWS[Math.floor(rng() * CURATED_NEWS.length)]!;
      const noise = (rng() - 0.5) * 0.012;
      const shock = Math.max(-0.045, Math.min(0.045, template.simulatedShock + noise));
      news.push({
        session,
        headline: template.headline,
        body: template.body,
        simulatedShock: shock,
        fictionalLabel: "Fictional scenario",
      });
      // Partial gap incorporation — reaction continues intraday.
      gap += shock * (0.35 + rng() * 0.45);
    }

    const open = clampPrice(prevClose * (1 + gap));
    const path: Candle["path"] = [{ t: 0, priceCents: open }];
    let p = open;
    const steps = INTRADAY_STEPS;
    // Pull range anchor slowly so mean reversion isn't glued to yesterday's close.
    anchor = Math.round(anchor * 0.92 + prevClose * 0.08);

    for (let i = 1; i <= steps; i++) {
      const prior = path[i - 1]!.priceCents;
      const mom = Math.log(p / Math.max(1, prior)) * params.momentum;
      const reversion = params.meanReversion * Math.log(anchor / Math.max(1, p));
      // Mid-session “U” shape: slightly higher activity early/late (illustrative).
      const sessPos = i / steps;
      const activity = 0.75 + 0.55 * Math.sin(Math.PI * sessPos);
      const drift = params.drift / steps + reversion / steps + mom / steps;
      const shock = (vol * activity) / Math.sqrt(steps) * fatTail(rng);
      const clamped = Math.max(-0.07, Math.min(0.07, drift + shock));
      const next = clampPrice(p * Math.exp(clamped));
      path.push({ t: i, priceCents: next });
      p = next;
    }

    // Rare liquidity air-pocket: stretch one extreme for a long wick (still on-path).
    if (rng() < 0.14) {
      const idx = 1 + Math.floor(rng() * (steps - 1));
      const dir = rng() < 0.5 ? -1 : 1;
      const spike = clampPrice(path[idx]!.priceCents * (1 + dir * (0.008 + rng() * 0.018)));
      path[idx] = { t: idx, priceCents: spike };
    }

    const ohlc = enforceOhlc(open, open, open, p, path);
    const rangeFrac =
      ohlc.highCents > 0 ? (ohlc.highCents - ohlc.lowCents) / ohlc.highCents : 0;
    const retAbs = Math.abs(Math.log(ohlc.closeCents / Math.max(1, prevClose)));
    // Volume rises with range + |return| + vol regime (illustrative, not real liquidity).
    const volume = Math.round(
      55_000 +
        rng() * 25_000 +
        rangeFrac * 1_200_000 +
        retAbs * 900_000 +
        vol * 420_000 +
        (news.some((n) => n.session === session) ? 40_000 + rng() * 60_000 : 0),
    );

    candles.push({
      session,
      label: sessionLabel(session),
      ...ohlc,
      volume,
      path,
    });

    prevReturn = Math.log(ohlc.closeCents / Math.max(1, prevClose));
    prevClose = ohlc.closeCents;
    prevVol = vol;
    prevRange = rangeFrac;
  }

  return { meta: { ...meta, engineVersion: ENGINE_VERSION }, candles, news, regimes };
}

/** Build a forming (partial) candle from the seeded intraday path — for live tape UI. */
export function formingCandleFromPath(base: Candle, tickIndex: number): Candle {
  if (!base.path.length) return base;
  const end = Math.min(Math.max(0, tickIndex), base.path.length - 1);
  const slice = base.path.slice(0, end + 1);
  const prices = slice.map((p) => p.priceCents);
  const open = prices[0]!;
  const close = prices[prices.length - 1]!;
  const high = Math.max(...prices);
  const low = Math.min(...prices);
  const progress = (end + 1) / base.path.length;
  return {
    ...base,
    openCents: open,
    highCents: high,
    lowCents: low,
    closeCents: close,
    volume: Math.max(1, Math.round(base.volume * progress)),
    path: slice,
  };
}

/** Learner-facing slice — never expose future candles, news, or regimes. */
export function visibleScenario(state: MarketLabState) {
  const end = Math.max(0, state.revealedSession);
  return {
    meta: state.meta,
    revealedSession: state.revealedSession,
    candles: state.candles.filter((c) => c.session <= end),
    news: state.news.filter((n) => n.session <= end),
    lastCloseCents: state.candles[end]?.closeCents ?? state.meta.startingPriceCents,
    phase: state.phase,
    portfolio: state.portfolio,
    orders: state.orders,
    fills: state.fills,
    decisions: state.decisions,
    lastFeedback: state.lastFeedback,
    skills: state.skills,
  };
}

export function askBidFromMid(midCents: number) {
  const half = Math.round((midCents * SPREAD_BPS) / 10_000 / 2);
  const slip = Math.round((midCents * SLIPPAGE_BPS) / 10_000);
  return {
    bidCents: Math.max(MIN_PRICE_CENTS, midCents - half - slip),
    askCents: midCents + half + slip,
  };
}

export function feeForNotional(notionalCents: number) {
  return Math.max(1, Math.round((notionalCents * FEE_BPS) / 10_000));
}

export function createInitialLabState(
  meta: ScenarioMeta = DEFAULT_SCENARIO,
  sessionCount = DEFAULT_SESSION_COUNT,
): MarketLabState {
  const generated = generateScenario(meta, sessionCount);
  return {
    version: 1,
    meta: generated.meta,
    revealedSession: 44, // denser history; future sessions stay hidden
    candles: generated.candles,
    news: generated.news,
    regimes: generated.regimes,
    decisions: [],
    orders: [],
    fills: [],
    portfolio: {
      cashCents: meta.startingCashCents,
      shares: 0,
      realizedPnlCents: 0,
    },
    skills: {
      market_basics: 0.2,
      charts: 0.2,
      candles: 0.1,
      orders: 0.05,
      risk: 0.05,
      reflection: 0.1,
    },
    journal: [],
    lastFeedback: null,
    phase: "observe",
  };
}

export function recordDecision(
  state: MarketLabState,
  kind: MarketLabState["decisions"][number]["kind"],
  reason: string,
  extras?: {
    hypothesis?: string;
    bias?: TradeBias;
    invalidation?: string;
    maxRiskPct?: number;
  },
): MarketLabState {
  const trimmed = reason.trim();
  if (trimmed.length < 8) {
    throw new Error("Write a short reason (at least a few words) before continuing.");
  }
  if (extras?.invalidation != null && extras.invalidation.trim().length > 0 && extras.invalidation.trim().length < 6) {
    throw new Error("Invalidation needs a clearer sentence (what would prove you wrong?).");
  }
  if (extras?.maxRiskPct != null && (extras.maxRiskPct <= 0 || extras.maxRiskPct > 5)) {
    throw new Error("Educational max risk is 0.1%–5% of virtual equity for V1.");
  }
  const decision: SessionDecision = {
    session: state.revealedSession,
    kind,
    reason: trimmed,
    hypothesis: extras?.hypothesis,
    bias: extras?.bias,
    invalidation: extras?.invalidation?.trim() || undefined,
    maxRiskPct: extras?.maxRiskPct,
  };
  return {
    ...state,
    decisions: [...state.decisions, decision],
    phase: "reveal",
  };
}

/** Aggregate consecutive session candles into a higher timeframe from the same path. */
export function aggregateCandles(candles: Candle[], groupSize: number): Candle[] {
  if (groupSize <= 1) return candles;
  const out: Candle[] = [];
  for (let i = 0; i < candles.length; i += groupSize) {
    const group = candles.slice(i, i + groupSize);
    if (!group.length) continue;
    const first = group[0]!;
    const last = group[group.length - 1]!;
    const path = group.flatMap((c) => c.path);
    out.push({
      session: first.session,
      label: `W${out.length + 1}`,
      openCents: first.openCents,
      highCents: Math.max(...group.map((c) => c.highCents)),
      lowCents: Math.min(...group.map((c) => c.lowCents)),
      closeCents: last.closeCents,
      volume: group.reduce((s, c) => s + c.volume, 0),
      path,
    });
  }
  return out;
}

/** Structure tags from already-visible candles only (no look-ahead). */
export function structureForSession(
  candles: Candle[],
  index: number,
): { tags: StructureTag[]; summary: string } {
  const c = candles[index];
  if (!c) return { tags: [], summary: "No candle." };
  const prev = index > 0 ? candles[index - 1] : null;
  const tags: StructureTag[] = [];
  if (prev) {
    if (c.highCents > prev.highCents) tags.push("higher_high");
    if (c.lowCents > prev.lowCents) tags.push("higher_low");
    if (c.highCents < prev.highCents) tags.push("lower_high");
    if (c.lowCents < prev.lowCents) tags.push("lower_low");
    if (c.highCents <= prev.highCents && c.lowCents >= prev.lowCents) tags.push("inside_bar");
    if (c.openCents > prev.closeCents) tags.push("gap_up");
    if (c.openCents < prev.closeCents) tags.push("gap_down");
  }
  const labels: Record<StructureTag, string> = {
    higher_high: "higher high",
    higher_low: "higher low",
    lower_high: "lower high",
    lower_low: "lower low",
    inside_bar: "inside bar",
    gap_up: "gap up vs prior close",
    gap_down: "gap down vs prior close",
  };
  const summary = tags.length
    ? `Structure (visible only): ${tags.map((t) => labels[t]).join(", ")}.`
    : "Structure: first visible session — wait for more bars before calling a trend.";
  return { tags, summary };
}

/** Suggested shares for 1% equity risk given stop distance in cents (educational). */
export function positionSizeForRisk(args: {
  equityCents: number;
  riskPct: number;
  entryCents: number;
  stopCents: number;
}) {
  const riskBudget = Math.floor((args.equityCents * args.riskPct) / 100);
  const perShare = Math.abs(args.entryCents - args.stopCents);
  if (perShare <= 0 || riskBudget <= 0) return 0;
  return Math.floor(riskBudget / perShare);
}

/**
 * Advance one session. Price path is independent of decisions/orders.
 * Then evaluate pending orders against the newly revealed session only.
 */
export function revealNextSession(state: MarketLabState): MarketLabState {
  if (state.revealedSession >= state.candles.length - 1) {
    return { ...state, phase: "reflect", lastFeedback: "Scenario complete — replay with a new seed to practise further." };
  }
  const nextIndex = state.revealedSession + 1;
  let next: MarketLabState = {
    ...state,
    revealedSession: nextIndex,
    phase: "feedback",
  };
  next = processPendingOrders(next, nextIndex);
  next = {
    ...next,
    lastFeedback: buildRevealFeedback(next, nextIndex),
  };
  return next;
}

function buildRevealFeedback(state: MarketLabState, session: number): string {
  const candle = state.candles[session]!;
  const prev = state.candles[session - 1];
  const change =
    prev == null
      ? 0
      : ((candle.closeCents - prev.closeCents) / prev.closeCents) * 100;
  const news = state.news.find((n) => n.session === session);
  const decision = [...state.decisions].reverse().find((d) => d.session === session - 1);
  const structure = structureForSession(state.candles.slice(0, session + 1), session);
  const parts = [
    `Session ${session + 1} revealed (fictional). Open $${(candle.openCents / 100).toFixed(2)}, high $${(candle.highCents / 100).toFixed(2)}, low $${(candle.lowCents / 100).toFixed(2)}, close $${(candle.closeCents / 100).toFixed(2)}.`,
    prev
      ? `Close changed about ${change >= 0 ? "+" : ""}${change.toFixed(2)}% from the prior close. Random uncertainty and expectations both play a role — a headline never guarantees direction.`
      : "",
    structure.summary,
    news
      ? `Fictional scenario news: “${news.headline}” Ask: did price confirm, ignore, or reverse that headline? ${news.body}`
      : "No scheduled fictional news this session.",
    decision
      ? `You chose "${decision.kind.replace("_", " ")}"${decision.bias ? ` · bias ${decision.bias}` : ""}${decision.maxRiskPct != null ? ` · max risk ${decision.maxRiskPct}%` : ""}. Reason: ${decision.reason}. Outcome alone cannot prove the decision was "right" — grade process and risk.`
      : "",
    decision?.invalidation
      ? `Your invalidation was: “${decision.invalidation}”. Check whether this new bar touched that idea.`
      : "",
  ];
  return parts.filter(Boolean).join(" ");
}

export function processPendingOrders(state: MarketLabState, session: number): MarketLabState {
  const candle = state.candles[session];
  if (!candle) return state;
  // Mid for quotes: open of newly revealed session (no look-ahead to high/low/close for market entry).
  const { bidCents, askCents } = askBidFromMid(candle.openCents);
  let portfolio: Portfolio = { ...state.portfolio };
  const fills: Fill[] = [...state.fills];
  const orders: VirtualOrder[] = state.orders.map((o) => ({ ...o }));

  for (let i = 0; i < orders.length; i++) {
    const order = orders[i]!;
    if (order.status !== "pending") continue;
    if (session <= order.enteredAfterSession) continue; // no same-bar / past-bar fill

    if (order.type === "market") {
      const px = order.side === "buy" ? askCents : bidCents;
      const result = tryFill(order, px, portfolio, session);
      orders[i] = result.order;
      portfolio = result.portfolio;
      if (result.fill) fills.push(result.fill);
      continue;
    }

    // Limit
    const limit = order.limitPriceCents ?? 0;
    if (order.side === "buy") {
      // Fill only if observed ask at/below limit (use session open ask; disclose OHLC ambiguity).
      if (askCents <= limit) {
        const result = tryFill(order, askCents, portfolio, session);
        orders[i] = result.order;
        portfolio = result.portfolio;
        if (result.fill) fills.push(result.fill);
      }
    } else if (bidCents >= limit) {
      const result = tryFill(order, bidCents, portfolio, session);
      orders[i] = result.order;
      portfolio = result.portfolio;
      if (result.fill) fills.push(result.fill);
    }
  }

  return { ...state, orders, fills, portfolio };
}

function tryFill(
  order: VirtualOrder,
  priceCents: number,
  portfolio: Portfolio,
  session: number,
): { order: VirtualOrder; portfolio: Portfolio; fill?: Fill } {
  const notional = priceCents * order.quantity;
  const fee = feeForNotional(notional);
  if (order.side === "buy") {
    const total = notional + fee;
    if (total > portfolio.cashCents) {
      return {
        order: {
          ...order,
          status: "rejected",
          rejectReason: "Insufficient virtual cash for quantity + fees.",
        },
        portfolio,
      };
    }
    return {
      order: {
        ...order,
        status: "filled",
        fillPriceCents: priceCents,
        feeCents: fee,
        filledAtSession: session,
      },
      portfolio: {
        cashCents: portfolio.cashCents - total,
        shares: portfolio.shares + order.quantity,
        realizedPnlCents: portfolio.realizedPnlCents,
      },
      fill: {
        orderId: order.id,
        session,
        side: "buy",
        quantity: order.quantity,
        priceCents,
        feeCents: fee,
        at: new Date().toISOString(),
      },
    };
  }

  if (order.quantity > portfolio.shares) {
    return {
      order: {
        ...order,
        status: "rejected",
        rejectReason: "Cannot sell more shares than you own (no shorting in V1).",
      },
      portfolio,
    };
  }
  const proceeds = notional - fee;
  return {
    order: {
      ...order,
      status: "filled",
      fillPriceCents: priceCents,
      feeCents: fee,
      filledAtSession: session,
    },
    portfolio: {
      cashCents: portfolio.cashCents + proceeds,
      shares: portfolio.shares - order.quantity,
      realizedPnlCents: portfolio.realizedPnlCents + proceeds,
    },
    fill: {
      orderId: order.id,
      session,
      side: "sell",
      quantity: order.quantity,
      priceCents,
      feeCents: fee,
      at: new Date().toISOString(),
    },
  };
}

export function placeOrder(
  state: MarketLabState,
  input: {
    side: VirtualOrder["side"];
    type: VirtualOrder["type"];
    quantity: number;
    limitPriceCents?: number;
    reason?: string;
  },
): MarketLabState {
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new Error("Quantity must be a positive whole number of shares.");
  }
  if (input.type === "limit" && (input.limitPriceCents == null || input.limitPriceCents <= 0)) {
    throw new Error("Limit orders need a positive limit price.");
  }
  const order: VirtualOrder = {
    id: `ord_${state.meta.seed}_${state.orders.length}_${Date.now().toString(36)}`,
    side: input.side,
    type: input.type,
    quantity: input.quantity,
    limitPriceCents: input.limitPriceCents,
    enteredAfterSession: state.revealedSession,
    status: "pending",
    createdAt: new Date().toISOString(),
    reason: input.reason?.trim(),
  };
  return {
    ...state,
    orders: [...state.orders, order],
    lastFeedback:
      "Order queued. Market orders fill at the next session’s opening quote (with illustrative spread/fees). No look-ahead on this session’s high/low/close.",
  };
}

export function equityCents(state: MarketLabState) {
  const last = state.candles[state.revealedSession]?.closeCents ?? 0;
  return state.portfolio.cashCents + state.portfolio.shares * last;
}

export function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  IChartApi,
  ISeriesApi,
  MouseEventParams,
  Time,
  UTCTimestamp,
} from "lightweight-charts";
import type { Candle, TimeframeId } from "@/lib/market-lab/types";
import {
  aggregateCandles,
  formatMoney,
  formingCandleFromPath,
  structureForSession,
} from "@/lib/market-lab/engine";
import { labelForTime, toChartPoints, type ChartCandlePoint } from "@/lib/market-lab/chart-data";
import {
  defaultIndicatorState,
  INDICATOR_DEFS,
  indicatorSeries,
  type IndicatorId,
} from "@/lib/market-lab/indicators";
import "./market-lab-chart.css";

type ChartMode = "candles" | "line";
type PlaybackSpeed = 0.5 | 1 | 2;

/** ~5s per session path at 1× — readable motion, not a flash. */
const TICK_MS = 220;
const SPEEDS: PlaybackSpeed[] = [0.5, 1, 2];

const OVERLAY_COLORS: Record<Exclude<IndicatorId, "rsi14">, string> = {
  ma9: "#c8ef3a",
  sma20: "#3ec4d4",
  ema12: "#f5a623",
};

function pctChange(from: number, to: number) {
  if (from <= 0) return 0;
  return ((to - from) / from) * 100;
}

function asTime(sec: number): UTCTimestamp {
  return sec as UTCTimestamp;
}

export function FictionalPriceChart({
  candles,
  symbol = "MGL",
  onSelect,
  playheadIndex,
  onPlayheadChange,
  onLivePrice,
  onTapeComplete,
  canAdvance = false,
  onNextSession,
}: {
  candles: Candle[];
  symbol?: string;
  onSelect?: (candle: Candle) => void;
  playheadIndex?: number;
  onPlayheadChange?: (index: number) => void;
  onLivePrice?: (priceCents: number, live: boolean) => void;
  onTapeComplete?: () => void;
  canAdvance?: boolean;
  /** Gated reveal — parent must enforce the learner decision gate. */
  onNextSession?: () => void;
}) {
  const [mode, setMode] = useState<ChartMode>("candles");
  const [tf, setTf] = useState<TimeframeId>("1S");
  const [indicators, setIndicators] = useState(defaultIndicatorState);
  const [localIndex, setLocalIndex] = useState<number | null>(null);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const [replayKey, setReplayKey] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [chartReady, setChartReady] = useState(false);

  const wrapRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const lineSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const overlaySeriesRef = useRef<Partial<Record<IndicatorId, ISeriesApi<"Line">>>>({});
  const rsiSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const pointsRef = useRef<ChartCandlePoint[]>([]);
  const fittedKeyRef = useRef<string>("");
  const onTapeCompleteRef = useRef(onTapeComplete);
  const onSelectRef = useRef(onSelect);
  const onPlayheadChangeRef = useRef(onPlayheadChange);
  const playingRef = useRef(playing);
  const tickRef = useRef(tick);

  const sessionCandles = candles;
  const lastSession = sessionCandles[sessionCandles.length - 1] ?? null;
  const lastSessionId = lastSession?.session ?? -1;
  const pathLen = lastSession?.path.length ?? 0;
  const forming = playing && tf === "1S" && lastSession != null && pathLen > 1 && tick < pathLen - 1;
  const pathEnd = Math.max(0, pathLen - 1);
  const tapeSyncKey = `${lastSessionId}|${replayKey}|${tf}`;
  const [prevTapeSyncKey, setPrevTapeSyncKey] = useState(tapeSyncKey);

  useEffect(() => {
    onTapeCompleteRef.current = onTapeComplete;
    onSelectRef.current = onSelect;
    onPlayheadChangeRef.current = onPlayheadChange;
  }, [onTapeComplete, onSelect, onPlayheadChange]);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  if (prevTapeSyncKey !== tapeSyncKey) {
    setPrevTapeSyncKey(tapeSyncKey);
    setTick(tf === "1S" && pathLen > 1 ? 0 : pathEnd);
    setPlaying(tf === "1S" && pathLen > 1);
  }

  useEffect(() => {
    if (tf !== "1S" || !lastSession || pathLen <= 1) return;
    if (!playing) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      const t = window.setTimeout(() => {
        setTick(lastSession.path.length - 1);
        setPlaying(false);
        onTapeCompleteRef.current?.();
      }, 0);
      return () => window.clearTimeout(t);
    }

    const delay = Math.max(60, Math.round(TICK_MS / speed));
    const id = window.setInterval(() => {
      if (!playingRef.current) return;
      const next = tickRef.current + 1;
      if (next >= lastSession.path.length - 1) {
        setTick(lastSession.path.length - 1);
        setPlaying(false);
        window.clearInterval(id);
        onTapeCompleteRef.current?.();
        return;
      }
      setTick(next);
    }, delay);

    return () => window.clearInterval(id);
  }, [playing, lastSessionId, pathLen, replayKey, speed, tf, lastSession]);

  const displayCandles = useMemo(() => {
    if (tf === "1W") return aggregateCandles(sessionCandles, 5);
    if (!sessionCandles.length) return [];
    if (!lastSession || pathLen <= 1 || tick >= pathEnd) return sessionCandles;
    return [...sessionCandles.slice(0, -1), formingCandleFromPath(lastSession, tick)];
  }, [sessionCandles, tf, lastSession, pathLen, tick, pathEnd]);

  const points = useMemo(() => toChartPoints(displayCandles), [displayCandles]);

  useEffect(() => {
    pointsRef.current = points;
  }, [points]);

  const closes = useMemo(() => displayCandles.map((c) => c.closeCents), [displayCandles]);

  const active = useMemo(() => {
    if (!displayCandles.length) return null;
    if (hoverTime != null) {
      const idx = points.findIndex((p) => p.time === hoverTime);
      if (idx >= 0) return idx;
    }
    if (tf === "1S" && playheadIndex != null) {
      return Math.min(Math.max(0, playheadIndex), displayCandles.length - 1);
    }
    if (localIndex != null && localIndex < displayCandles.length) return localIndex;
    return displayCandles.length - 1;
  }, [displayCandles, hoverTime, localIndex, playheadIndex, points, tf]);

  const selected = active != null ? displayCandles[active] : null;
  const last = displayCandles[displayCandles.length - 1];
  const prev = displayCandles.length > 1 ? displayCandles[displayCandles.length - 2] : null;
  const lastChange = last && prev ? last.closeCents - prev.closeCents : 0;
  const lastPct = last && prev ? pctChange(prev.closeCents, last.closeCents) : 0;
  const lastUp = lastChange >= 0;
  const selChange = selected ? selected.closeCents - selected.openCents : 0;
  const selPct = selected ? pctChange(selected.openCents, selected.closeCents) : 0;
  const selUp = selChange >= 0;
  const livePrinting = Boolean(forming);
  const replayState = !livePrinting;

  const structure =
    selected && tf === "1S"
      ? structureForSession(
          sessionCandles,
          sessionCandles.findIndex((c) => c.session === selected.session),
        )
      : null;

  useEffect(() => {
    if (!last) return;
    onLivePrice?.(last.closeCents, livePrinting);
  }, [last, livePrinting, onLivePrice]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    let cancelled = false;
    let chart: IChartApi | null = null;

    void import("lightweight-charts").then((lw) => {
      if (cancelled || !canvasRef.current) return;
      chart = lw.createChart(canvasRef.current, {
        autoSize: true,
        layout: {
          background: { type: lw.ColorType.Solid, color: "#07111f" },
          textColor: "#9aabc0",
          fontSize: 11,
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          attributionLogo: true,
        },
        grid: {
          vertLines: { color: "#152033" },
          horzLines: { color: "#152033" },
        },
        crosshair: {
          mode: lw.CrosshairMode.Normal,
          vertLine: { color: "#3ec4d4", labelBackgroundColor: "#0b3a42" },
          horzLine: { color: "#3ec4d4", labelBackgroundColor: "#0b3a42" },
        },
        rightPriceScale: { borderColor: "#1c2a3d" },
        timeScale: {
          borderColor: "#1c2a3d",
          timeVisible: false,
          secondsVisible: false,
          rightOffset: 4,
          barSpacing: 9,
          minBarSpacing: 3,
          tickMarkFormatter: (time: Time) =>
            labelForTime(pointsRef.current, Number(time)),
        },
        localization: {
          timeFormatter: (time: Time) => labelForTime(pointsRef.current, Number(time)),
        },
        handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true },
        handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
      });

      const priceFormat = {
        type: "custom" as const,
        minMove: 0.01,
        formatter: (price: number) => `$${price.toFixed(2)}`,
      };
      const candlesSeries = chart.addSeries(lw.CandlestickSeries, {
        upColor: "#26a69a",
        downColor: "#ef5350",
        wickUpColor: "#26a69a",
        wickDownColor: "#ef5350",
        borderVisible: false,
        lastValueVisible: true,
        priceLineVisible: true,
        priceLineColor: "#3ec4d4",
        priceFormat,
      });
      const lineSeries = chart.addSeries(lw.LineSeries, {
        color: "#3ec4d4",
        lineWidth: 2,
        lastValueVisible: true,
        priceLineVisible: true,
        visible: false,
        priceFormat,
      });
      const volumePane = chart.addPane();
      volumePane.setStretchFactor(0.22);
      chart.panes()[0]?.setStretchFactor(1);
      const volumeSeries = volumePane.addSeries(lw.HistogramSeries, {
        priceFormat: {
          type: "custom",
          minMove: 1,
          formatter: (price: number) => {
            if (price >= 1_000_000) return `${(price / 1_000_000).toFixed(1)}M`;
            if (price >= 1_000) return `${Math.round(price / 1_000)}K`;
            return String(Math.round(price));
          },
        },
        lastValueVisible: false,
        priceLineVisible: false,
      });
      volumePane.priceScale("right").applyOptions({
        scaleMargins: { top: 0.12, bottom: 0 },
      });
      chart.priceScale("right").applyOptions({
        scaleMargins: { top: 0.08, bottom: 0.08 },
      });

      const onMove = (param: MouseEventParams<Time>) => {
        if (param.time == null) {
          setHoverTime(null);
          return;
        }
        setHoverTime(Number(param.time));
      };
      const onClick = (param: MouseEventParams<Time>) => {
        if (param.time == null) return;
        const idx = pointsRef.current.findIndex((p) => p.time === Number(param.time));
        if (idx < 0) return;
        setLocalIndex(idx);
        onPlayheadChangeRef.current?.(idx);
      };

      chart.subscribeCrosshairMove(onMove);
      chart.subscribeClick(onClick);

      chartRef.current = chart;
      candleSeriesRef.current = candlesSeries;
      lineSeriesRef.current = lineSeries;
      volumeSeriesRef.current = volumeSeries;
      setChartReady(true);
    });

    return () => {
      cancelled = true;
      setChartReady(false);
      overlaySeriesRef.current = {};
      rsiSeriesRef.current = null;
      candleSeriesRef.current = null;
      lineSeriesRef.current = null;
      volumeSeriesRef.current = null;
      chartRef.current = null;
      chart?.remove();
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    const candleSeries = candleSeriesRef.current;
    const lineSeries = lineSeriesRef.current;
    const volumeSeries = volumeSeriesRef.current;
    if (!chartReady || !chart || !candleSeries || !lineSeries || !volumeSeries) return;

    const candleData = points.map((p) => ({
      time: asTime(p.time),
      open: p.open,
      high: p.high,
      low: p.low,
      close: p.close,
    }));
    const lineData = points.map((p) => ({ time: asTime(p.time), value: p.close }));
    const volumeData = points.map((p) => ({
      time: asTime(p.time),
      value: p.volume,
      color: p.close >= p.open ? "rgba(38,166,154,0.55)" : "rgba(239,83,80,0.55)",
    }));

    candleSeries.setData(candleData);
    lineSeries.setData(lineData);
    volumeSeries.setData(volumeData);
    candleSeries.applyOptions({ visible: mode === "candles" });
    lineSeries.applyOptions({ visible: mode === "line" });

    void import("lightweight-charts").then((lw) => {
      if (chartRef.current !== chart) return;
      for (const def of INDICATOR_DEFS) {
        if (def.kind !== "overlay") continue;
        const enabled = indicators[def.id];
        let series = overlaySeriesRef.current[def.id];
        if (enabled && !series) {
          series = chart.addSeries(lw.LineSeries, {
            color: OVERLAY_COLORS[def.id as Exclude<IndicatorId, "rsi14">],
            lineWidth: 2,
            lastValueVisible: false,
            priceLineVisible: false,
            crosshairMarkerVisible: false,
            priceFormat: {
              type: "custom",
              minMove: 0.01,
              formatter: (price: number) => `$${price.toFixed(2)}`,
            },
          });
          overlaySeriesRef.current[def.id] = series;
        }
        if (!enabled && series) {
          chart.removeSeries(series);
          delete overlaySeriesRef.current[def.id];
          continue;
        }
        if (enabled && series) {
          const values = indicatorSeries(closes, def);
          series.setData(
            values.flatMap((v, i) =>
              v == null ? [] : [{ time: asTime(points[i]!.time), value: v / 100 }],
            ),
          );
        }
      }

      if (indicators.rsi14) {
        if (!rsiSeriesRef.current) {
          const pane = chart.addPane();
          pane.setStretchFactor(0.28);
          chart.panes()[0]?.setStretchFactor(1);
          chart.panes()[1]?.setStretchFactor(0.22);
          rsiSeriesRef.current = pane.addSeries(lw.LineSeries, {
            color: "#c8ef3a",
            lineWidth: 2,
            lastValueVisible: true,
            priceLineVisible: false,
            priceFormat: {
              type: "custom",
              minMove: 0.01,
              formatter: (price: number) => price.toFixed(2),
            },
          });
        }
        const rsiDef = INDICATOR_DEFS.find((d) => d.id === "rsi14")!;
        const values = indicatorSeries(closes, rsiDef);
        rsiSeriesRef.current.setData(
          values.flatMap((v, i) =>
            v == null ? [] : [{ time: asTime(points[i]!.time), value: v }],
          ),
        );
      } else if (rsiSeriesRef.current) {
        chart.removeSeries(rsiSeriesRef.current);
        rsiSeriesRef.current = null;
        if (chart.panes().length > 2) chart.removePane(chart.panes().length - 1);
      }
    });

    const fitKey = `${tf}|${sessionCandles.length}|${mode}`;
    if (fittedKeyRef.current !== fitKey) {
      fittedKeyRef.current = fitKey;
      chart.timeScale().fitContent();
    }
  }, [chartReady, points, closes, mode, indicators, tf, sessionCandles.length]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  function selectIndex(i: number) {
    setLocalIndex(i);
    const c = displayCandles[i];
    if (c) onSelect?.(c);
    if (tf === "1S") onPlayheadChange?.(i);
  }

  function replayTape() {
    setPlaying(true);
    setReplayKey((k) => k + 1);
  }

  async function toggleFullscreen() {
    const node = wrapRef.current;
    if (!fullscreen) {
      setFullscreen(true);
      try {
        await node?.requestFullscreen?.();
      } catch {
        /* CSS fullscreen still applies */
      }
      return;
    }
    setFullscreen(false);
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        /* ignore */
      }
    }
  }

  const selectedTimeLabel =
    selected && points[active ?? -1] ? labelForTime(points, points[active ?? 0]!.time) : "";

  return (
    <figure
      ref={wrapRef}
      className={`lab-chart${fullscreen ? " lab-chart--fullscreen" : ""}`}
      data-testid="lab-chart"
    >
      <figcaption className="lab-chart__toolbar">
        <span className="font-semibold tracking-wide text-white">
          {symbol}
          <span className="ml-1.5 font-normal text-[#7f8da3]">· Fictional · {tf}</span>
        </span>
        <span className="lab-chart__badge bg-[#26a69a]/15 text-[#26a69a]">
          Fictional · Virtual · No real money
        </span>
        <span
          className={`lab-chart__badge ${
            livePrinting ? "animate-pulse bg-[#3ec4d4]/20 text-[#8ee7f2]" : "bg-white/10 text-[#c5d0de]"
          }`}
        >
          {livePrinting ? "Simulated Live" : "Replay"}
        </span>
        {selected ? (
          <span className="lab-chart__ohlc">
            <span>
              {selectedTimeLabel || selected.label}
            </span>
            <span>
              O <span className="text-white">{formatMoney(selected.openCents)}</span>
            </span>
            <span>
              H <span className="text-white">{formatMoney(selected.highCents)}</span>
            </span>
            <span>
              L <span className="text-white">{formatMoney(selected.lowCents)}</span>
            </span>
            <span>
              C <span className="text-white">{formatMoney(selected.closeCents)}</span>
            </span>
            <span className={selUp ? "text-[#26a69a]" : "text-[#ef5350]"}>
              {selUp ? "+" : "−"}
              {formatMoney(Math.abs(selChange)).replace("$", "")} ({selUp ? "+" : ""}
              {selPct.toFixed(2)}%)
            </span>
          </span>
        ) : null}
      </figcaption>

      <div className="lab-chart__controls" role="toolbar" aria-label="Chart controls">
        {(["1S", "1W"] as TimeframeId[]).map((id) => (
          <button
            key={id}
            type="button"
            className="lab-chart__btn"
            aria-pressed={tf === id}
            onClick={() => setTf(id)}
          >
            {id}
          </button>
        ))}
        <button
          type="button"
          className="lab-chart__btn"
          aria-pressed={mode === "candles"}
          onClick={() => setMode("candles")}
        >
          Candles
        </button>
        <button
          type="button"
          className="lab-chart__btn"
          aria-pressed={mode === "line"}
          onClick={() => setMode("line")}
        >
          Line
        </button>
        {INDICATOR_DEFS.map((def) => (
          <button
            key={def.id}
            type="button"
            className="lab-chart__btn"
            aria-pressed={indicators[def.id]}
            title={def.hint}
            onClick={() =>
              setIndicators((prev) => ({ ...prev, [def.id]: !prev[def.id] }))
            }
          >
            {def.label}
          </button>
        ))}
        <button
          type="button"
          className="lab-chart__btn lab-chart__btn--live"
          aria-pressed={playing}
          onClick={() => {
            if (tick >= pathEnd) replayTape();
            else setPlaying(true);
          }}
        >
          Play
        </button>
        <button
          type="button"
          className="lab-chart__btn"
          aria-pressed={!playing}
          onClick={() => setPlaying(false)}
        >
          Pause
        </button>
        <button type="button" className="lab-chart__btn" onClick={replayTape}>
          Replay tape
        </button>
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            className="lab-chart__btn"
            aria-pressed={speed === s}
            onClick={() => setSpeed(s)}
          >
            {s}×
          </button>
        ))}
        <button
          type="button"
          className="lab-chart__btn"
          disabled={!canAdvance}
          onClick={() => onNextSession?.()}
          title="Advance only after a recorded plan — future sessions stay hidden until you decide"
        >
          Next session
        </button>
        <button
          type="button"
          className="lab-chart__btn"
          aria-pressed={fullscreen}
          onClick={() => void toggleFullscreen()}
        >
          {fullscreen ? "Exit full screen" : "Full screen"}
        </button>
      </div>

      <div className="lab-chart__canvas-wrap">
        {last ? (
          <div
            className={`pointer-events-none absolute right-16 top-2 z-10 rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
              lastUp ? "bg-[#26a69a] text-[#07111f]" : "bg-[#ef5350] text-white"
            } ${livePrinting ? "ring-2 ring-[#3ec4d4]/50" : ""}`}
          >
            {formatMoney(last.closeCents)}
          </div>
        ) : null}
        <div
          ref={canvasRef}
          className="lab-chart__canvas"
          role="img"
          aria-label={`${symbol} fictional ${mode} chart at ${tf}. ${
            livePrinting
              ? "Simulated live tape printing the current session."
              : "Replay view of revealed sessions. Future sessions stay hidden."
          } Drag to pan, scroll or pinch to zoom.`}
        />
      </div>

      {tf === "1S" && sessionCandles.length > 1 ? (
        <div className="flex items-center gap-3 border-t border-white/10 px-3 py-2">
          <input
            id="lab-playhead"
            type="range"
            min={0}
            max={sessionCandles.length - 1}
            value={active ?? sessionCandles.length - 1}
            onChange={(e) => selectIndex(Number(e.target.value))}
            className="h-2 w-full accent-[#3ec4d4]"
            aria-label="Session playhead"
            aria-valuetext={`Session ${(active ?? 0) + 1} of ${sessionCandles.length}`}
          />
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#7f8da3]">
            {(active ?? 0) + 1}/{sessionCandles.length}
          </span>
        </div>
      ) : null}

      <div className="lab-chart__footer">
        <p>
          {livePrinting
            ? `Simulated live: printing this revealed session (${tick + 1}/${pathLen}). The next session stays hidden until you decide.`
            : structure
              ? structure.summary
              : tf === "1W"
                ? "Weekly bars aggregate five sessions from the same seeded path."
                : indicators.ma9
                  ? "MA9 follows closes only — a teaching overlay, not a buy/sell signal."
                  : "Scrub history · future sessions stay hidden until you reveal them."}
        </p>
        <p>
          Charts by{" "}
          <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">
            TradingView Lightweight Charts™
          </a>
          . Copyright © TradingView, Inc.
        </p>
        {last ? (
          <p className="font-mono tabular-nums">
            Last {formatMoney(last.closeCents)}{" "}
            <span className={lastUp ? "text-[#26a69a]" : "text-[#ef5350]"}>
              {lastUp ? "+" : ""}
              {lastPct.toFixed(2)}%
            </span>
            {replayState ? " · Replay" : ""}
          </p>
        ) : null}
      </div>
    </figure>
  );
}

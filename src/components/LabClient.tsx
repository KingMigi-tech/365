"use client";

import Link from "next/link";
import { EducationalLineChart, SAMPLE_CLOSES } from "@/components/EducationalLineChart";
import { GateBanner } from "@/components/GateBanner";
import { OhlcCandleBuilder } from "@/components/OhlcCandleBuilder";
import { useMiguelStore } from "@/lib/progress/use-store";

export function LabClient() {
  const store = useMiguelStore();
  const completed = Object.values(store.dayProgress).filter((p) => p.status === "completed");
  const maxCompleted = completed.reduce((m, p) => Math.max(m, p.day), 0);
  const day4Done = maxCompleted >= 4 || store.dayProgress["4"]?.status === "completed";
  const day6Done = maxCompleted >= 6 || store.dayProgress["6"]?.status === "completed";

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Practice Lab
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-fraunces)] text-3xl">
          Learn the chart before the trade
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--ink-soft)]">
          Guided chart-reading with fictional sample data. Simulated buy/sell orders stay locked
          until order and risk lessons are complete — learning progress unlocks practice, not
          calendar dates or virtual profit.
        </p>
      </header>

      <section className="space-y-3" aria-labelledby="lab-line">
        <h2 id="lab-line" className="font-[family-name:var(--font-fraunces)] text-xl">
          1. Line chart laboratory
        </h2>
        {day4Done ? (
          <>
            <EducationalLineChart points={SAMPLE_CLOSES} />
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 text-sm">
              <p className="font-semibold">Guided check</p>
              <p className="mt-1 text-[var(--ink-soft)]">
                From Tuesday (22) to Wednesday (21), price moved down by 1. Horizontal axis = time;
                vertical axis = price. Timeframes (1h / 4h) are not taught here — axes first.
              </p>
              <Link
                href="/learn/4"
                className="mt-3 inline-flex text-[var(--teal)] underline-offset-2 hover:underline"
              >
                Open Day 4 lesson
              </Link>
            </div>
          </>
        ) : (
          <GateBanner
            title="Line chart lab unlocks after Day 4"
            body="We teach time and price axes in Day 4 before asking you to read a chart. Complete Days 1–4 first."
          />
        )}
      </section>

      <section className="space-y-3" aria-labelledby="lab-ohlc">
        <h2 id="lab-ohlc" className="font-[family-name:var(--font-fraunces)] text-xl">
          2. One candle — Open / High / Low / Close
        </h2>
        {day6Done ? (
          <>
            <EducationalLineChart
              points={SAMPLE_CLOSES}
              allowCandleView
              showOhlcWalkthrough
            />
            <OhlcCandleBuilder />
            <p className="text-sm text-[var(--ink-soft)]">
              Walkthrough + builder use fictional OHLC only — never live market data or real orders.
            </p>
            <Link
              href="/learn/6"
              className="inline-flex text-sm text-[var(--teal)] underline-offset-2 hover:underline"
            >
              Review Day 6
            </Link>
          </>
        ) : (
          <GateBanner
            title="Candles unlock after Day 6"
            body="Axes and line charts come before OHLC. No multi-timeframe tools until those foundations are done."
          />
        )}
      </section>

      <section className="space-y-3" aria-labelledby="lab-tf">
        <h2 id="lab-tf" className="font-[family-name:var(--font-fraunces)] text-xl">
          3. Timeframes
        </h2>
        <GateBanner
          title="Planned — after OHLC mastery"
          body="A guided 1h vs daily comparison will open only after candle reading is solid. Comparing timeframes before OHLC is intentionally blocked."
        />
      </section>

      <section className="space-y-3" aria-labelledby="lab-sim">
        <h2 id="lab-sim" className="font-[family-name:var(--font-fraunces)] text-xl">
          4. Simulated trades
        </h2>
        <GateBanner
          title="Virtual orders are optional and locked for now"
          body="Paper trading opens only after order types, costs, and risk-per-trade lessons. Missing a calendar day never forces a trade for streak credit. All future funds will be labelled virtual."
        />
      </section>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CinematicSceneFrame } from "./CinematicSceneFrame";

type Beat = "open" | "phone" | "food";

const PLATES: Record<
  Beat,
  { src: string; caption: string; cash: number; rain?: boolean }
> = {
  open: {
    src: "/journey-art/scenes/a01-room-rent-worry.jpg",
    caption:
      "One hundred dollars. Rent due soon. The room already knows the pressure — the balance sits in the UI.",
    cash: 100,
    rain: true,
  },
  phone: {
    src: "/journey-art/scenes/a01-evening-phone.jpg",
    caption:
      "You topped up the phone. Reachable for work — kitchen still bare, rent note still on the fridge.",
    cash: 85,
  },
  food: {
    src: "/journey-art/scenes/a01-evening-food.jpg",
    caption:
      "You bought staples. Energy back — phone still dark. Different room state, same person.",
    cash: 78,
  },
};

function money(n: number) {
  return `$${n.toFixed(2)} MGL`;
}

/**
 * Polished local demo: one opening plate + two consequence plates.
 * Does not mutate the live Life save — review before wiring/deploy.
 */
export function CinematicDemoClient() {
  const [beat, setBeat] = useState<Beat>("open");
  const plate = PLATES[beat];

  const hud = useMemo(
    () => ({
      dayLabel: "Demo · A01 · World day 1",
      cashLabel: money(plate.cash),
      caption: plate.caption,
    }),
    [plate],
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-14">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Cinematic 2D demo · not deployed as production default
        </p>
        <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--ink)] sm:text-4xl">
          Two decisions. Two rooms. One face.
        </h1>
        <p className="max-w-2xl text-sm text-[var(--ink-soft)]">
          Premium semi-realistic plates with subtle camera drift, lamp flicker, and optional rain.
          Financial UI stays outside the painting. Geometric SVG is not used here.
        </p>
      </header>

      <CinematicSceneFrame
        key={beat}
        imageSrc={plate.src}
        imageAlt={plate.caption}
        hud={hud}
        rain={plate.rain}
        motion
      />

      {beat === "open" ? (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 sm:p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--cyan)]">
            Choose one path
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-fraunces)] text-xl text-[var(--ink)]">
            Friday evening — the last hundred
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            Same character. The apartment should change with what you actually spend.
          </p>
          <div className="mt-4 grid gap-2">
            <button
              type="button"
              className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3 text-left transition hover:border-[var(--lime)] hover:bg-[color-mix(in_oklab,var(--lime)_12%,transparent)]"
              onClick={() => setBeat("phone")}
            >
              <p className="font-semibold text-[var(--ink)]">Top up the phone (−$15)</p>
              <p className="mt-1 text-xs text-[var(--ink-soft)]">
                Stay reachable. Room shows a lit phone; kitchen stays empty.
              </p>
            </button>
            <button
              type="button"
              className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3 text-left transition hover:border-[var(--lime)] hover:bg-[color-mix(in_oklab,var(--lime)_12%,transparent)]"
              onClick={() => setBeat("food")}
            >
              <p className="font-semibold text-[var(--ink)]">Buy basics (−$22)</p>
              <p className="mt-1 text-xs text-[var(--ink-soft)]">
                Rice, eggs, soap. Room shows groceries; phone stays dark.
              </p>
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 sm:p-5 space-y-3">
          <h2 className="font-[family-name:var(--font-fraunces)] text-xl text-[var(--ink)]">
            {beat === "phone" ? "Outcome: connectivity" : "Outcome: staples"}
          </h2>
          <p className="text-sm text-[var(--ink-soft)]">
            Cash is now {money(plate.cash)}. The painting changed with the decision — not a mood
            filter on the same image.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-full border border-[var(--border)] px-4 py-2 text-sm"
              onClick={() => setBeat("open")}
            >
              Reset demo
            </button>
            <button
              type="button"
              className="rounded-full border border-[var(--border)] px-4 py-2 text-sm"
              onClick={() => setBeat(beat === "phone" ? "food" : "phone")}
            >
              Compare other outcome
            </button>
          </div>
        </section>
      )}

      <p className="text-xs text-[var(--ink-soft)]">
        Review only —{" "}
        <Link href="/world" className="text-[var(--teal)] underline">
          Life
        </Link>
        {" · "}
        <Link href="/world/characters" className="text-[var(--teal)] underline">
          Characters
        </Link>
        . Approve before production deploy.
      </p>
    </div>
  );
}

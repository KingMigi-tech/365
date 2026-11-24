"use client";

import Link from "next/link";
import { CinematicSceneFrame } from "./CinematicSceneFrame";

const SCENE = {
  src: "/journey-art/scenes/a01-room-rent-worry.jpg",
  alt: "Modest apartment at dusk: a worried young adult at a worn table with bills, wallet, and a rent note on the fridge.",
};

export function ArtReviewClient() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Art direction review · not deployed as final
        </p>
        <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--ink)] sm:text-4xl">
          One scene: rent pressure
        </h1>
        <p className="max-w-2xl text-sm text-[var(--ink-soft)]">
          Illustrated world plate only — cash and day sit in UI chrome. Geometric SVG prototype is
          retired for this direction. Approve before we extend plates or deploy.
        </p>
      </header>

      <CinematicSceneFrame
        imageSrc={SCENE.src}
        imageAlt={SCENE.alt}
        hud={{
          dayLabel: "World day 1 · Connected Lives",
          cashLabel: "$100.00 MGL",
          debtLabel: "Debt $0.00",
          caption:
            "The room share is due soon. The note on the fridge is part of the world — the balance is not.",
        }}
      />

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 sm:p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--cyan)]">
          Sample choice chrome (UI, not painted into art)
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-fraunces)] text-xl text-[var(--ink)]">
          Friday, 6:12 p.m. — the last hundred
        </h2>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Wallet holds $100.00 MGL. Room share due in a few days. How the apartment looks next will
          follow what you actually spend — not a mood filter.
        </p>
        <div className="mt-4 grid gap-2">
          {[
            "Top up the phone (−$15)",
            "Buy basics (−$22)",
            "Pawn an old radio (+$35)",
          ].map((label) => (
            <div
              key={label}
              className="rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3 py-3 text-sm font-semibold text-[var(--ink)]"
            >
              {label}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2 text-sm text-[var(--ink-soft)]">
        <h2 className="font-[family-name:var(--font-fraunces)] text-lg text-[var(--ink)]">
          Review checklist
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Does this feel like a narrative game still, not a diagram?</li>
          <li>Is the character expressive and anatomically believable?</li>
          <li>Do environment details (bills, fridge note, empty cupboard) carry rent stress?</li>
          <li>Is financial HUD clearly separate from the painting?</li>
          <li>Mobile: crop still reads the face + table clutter?</li>
        </ul>
        <p className="pt-2">
          Direction notes:{" "}
          <Link href="/world" className="text-[var(--teal)] underline">
            back to Life
          </Link>
          . Spec: <code className="text-[var(--ink)]">docs/VISUAL_DIRECTION_V2.md</code>
        </p>
      </section>
    </div>
  );
}

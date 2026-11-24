"use client";

import Image from "next/image";
import Link from "next/link";
import { getPlayerCharacter, JOURNEY_CHARACTERS } from "@/domain/life/visual/characters";

export function CharactersReviewClient() {
  const player = getPlayerCharacter();
  const npcs = JOURNEY_CHARACTERS.filter((c) => c.id !== "player_default");

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Character bible · A01 + A02
        </p>
        <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--ink)] sm:text-4xl">
          Your protagonist
        </h1>
        <p className="max-w-2xl text-sm text-[var(--ink-soft)]">
          Main character is your uploaded portrait. Listed once for both stories. Expression sheet
          keeps the same face for later plates.
        </p>
        <p className="text-xs text-[var(--ink-soft)]">
          <Link href="/world/art-review" className="text-[var(--teal)] underline">
            Scene plate
          </Link>
          {" · "}
          <Link href="/world" className="text-[var(--teal)] underline">
            Life
          </Link>
        </p>
      </header>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)]">
          <div className="relative aspect-[3/4] w-full bg-[oklch(0.2_0.02_250)]">
            <Image
              src={player.imageSrc}
              alt="Player portrait — main character"
              fill
              className="object-cover object-top"
              sizes="(max-width: 1024px) 100vw, 480px"
              priority
            />
          </div>
          <div className="space-y-1 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--teal)]">
              {player.id} · A01 · A02
            </p>
            <h2 className="font-semibold text-[var(--ink)]">{player.displayName}</h2>
            <p className="text-xs text-[var(--ink-soft)]">{player.role}</p>
            <p className="text-xs text-[var(--ink-soft)]">{player.continuityNotes}</p>
          </div>
        </article>

        {player.sheetSrc ? (
          <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)]">
            <div className="relative aspect-[16/10] w-full bg-[oklch(0.2_0.02_250)] lg:aspect-auto lg:min-h-[28rem]">
              <Image
                src={player.sheetSrc}
                alt="Player expression sheet"
                fill
                className="object-contain p-2"
                sizes="(max-width: 1024px) 100vw, 480px"
              />
            </div>
            <div className="space-y-1 p-4">
              <h2 className="font-semibold text-[var(--ink)]">Expression sheet</h2>
              <p className="text-xs text-[var(--ink-soft)]">
                Four moods, same identity — used when building new scenes so he never becomes a
                different person.
              </p>
            </div>
          </article>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="font-[family-name:var(--font-fraunces)] text-xl text-[var(--ink)]">
          Supporting cast (A01 / A02)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {npcs.map((c) => (
            <article
              key={c.id}
              className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)]"
            >
              <div className="relative aspect-[3/4] w-full bg-[oklch(0.2_0.02_250)]">
                <Image
                  src={c.imageSrc}
                  alt={`${c.displayName} — ${c.role}`}
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 640px) 100vw, 320px"
                />
              </div>
              <div className="space-y-1 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--teal)]">
                  {c.id} · {c.stories.join(" · ")}
                </p>
                <h3 className="font-semibold text-[var(--ink)]">{c.displayName}</h3>
                <p className="text-xs text-[var(--ink-soft)]">{c.role}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { JOURNEY_CHARACTERS } from "@/domain/life/visual/characters";

export function CharactersReviewClient() {
  const a01 = JOURNEY_CHARACTERS.filter((c) => c.stories.includes("A01"));
  const a02 = JOURNEY_CHARACTERS.filter((c) => c.stories.includes("A02"));

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--teal)]">
          Character bible · A01 + A02 only
        </p>
        <h1 className="font-[family-name:var(--font-fraunces)] text-3xl text-[var(--ink)] sm:text-4xl">
          Locked faces before environments
        </h1>
        <p className="max-w-2xl text-sm text-[var(--ink-soft)]">
          Same player across both stories. NPCs are distinct people in the same art style. No
          geometric placeholders here. Environments come after you approve these.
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

      <StoryBlock title="A01 — The Last Hundred" chars={a01} />
      <StoryBlock title="A02 — The Bus Pass Dilemma" chars={a02} />
    </div>
  );
}

function StoryBlock({
  title,
  chars,
}: {
  title: string;
  chars: typeof JOURNEY_CHARACTERS;
}) {
  return (
    <section className="space-y-4">
      <h2 className="font-[family-name:var(--font-fraunces)] text-xl text-[var(--ink)]">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {chars.map((c) => (
          <article
            key={c.id}
            className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)]"
          >
            <div className="relative aspect-[4/3] w-full bg-[oklch(0.2_0.02_250)]">
              <Image
                src={c.imageSrc}
                alt={`${c.displayName} — ${c.role}`}
                fill
                className="object-contain"
                sizes="(max-width: 640px) 100vw, 480px"
              />
            </div>
            <div className="space-y-1 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--teal)]">
                {c.id}
              </p>
              <h3 className="font-semibold text-[var(--ink)]">{c.displayName}</h3>
              <p className="text-xs text-[var(--ink-soft)]">{c.role}</p>
              <p className="text-xs text-[var(--ink-soft)]">{c.continuityNotes}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

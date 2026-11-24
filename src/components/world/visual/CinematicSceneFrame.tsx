"use client";

import Image from "next/image";
import type { ReactNode } from "react";

export type CinematicHud = {
  dayLabel: string;
  cashLabel: string;
  debtLabel?: string;
  caption: string;
};

type Props = {
  /** Public path under /journey-art/… */
  imageSrc: string;
  imageAlt: string;
  hud: CinematicHud;
  /** Optional footer under the frame (choices stay outside). */
  children?: ReactNode;
};

/**
 * World plate (illustration) + polished UI chrome.
 * Money/day never painted into the artwork.
 */
export function CinematicSceneFrame({ imageSrc, imageAlt, hud, children }: Props) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[oklch(0.18_0.02_250)] shadow-[0_24px_60px_oklch(0.2_0.03_250_/_0.35)]">
      <div className="relative aspect-[16/9] w-full">
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 960px"
          className="object-cover object-[center_35%]"
        />
        {/* Soft vignette so overlays stay readable without painting the plate */}
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,oklch(0.15_0.02_250_/_0.45)_0%,transparent_28%,transparent_62%,oklch(0.12_0.02_250_/_0.72)_100%)]"
          aria-hidden
        />

        <div className="absolute left-3 top-3 right-3 flex flex-wrap items-start justify-between gap-2 sm:left-4 sm:top-4 sm:right-4">
          <p className="rounded-full bg-[oklch(0.12_0.02_250_/_0.72)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[oklch(0.86_0.04_85)] backdrop-blur-md">
            {hud.dayLabel}
          </p>
          <div className="rounded-2xl bg-[oklch(0.12_0.02_250_/_0.78)] px-3 py-2 text-right backdrop-blur-md">
            <p className="font-mono text-sm tabular-nums text-[oklch(0.95_0.02_90)] sm:text-base">
              {hud.cashLabel}
            </p>
            {hud.debtLabel ? (
              <p className="mt-0.5 font-mono text-[10px] tabular-nums text-[oklch(0.78_0.04_30)]">
                {hud.debtLabel}
              </p>
            ) : null}
          </div>
        </div>

        <figcaption className="absolute inset-x-0 bottom-0 px-3 pb-3 pt-10 sm:px-4 sm:pb-4">
          <p className="max-w-xl text-sm leading-snug text-[oklch(0.94_0.02_90)] sm:text-base">
            {hud.caption}
          </p>
        </figcaption>
      </div>
      {children}
    </figure>
  );
}

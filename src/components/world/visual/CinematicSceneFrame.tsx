"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import "./cinematic-motion.css";

export type CinematicHud = {
  dayLabel: string;
  cashLabel: string;
  debtLabel?: string;
  caption: string;
};

type Props = {
  imageSrc: string;
  imageAlt: string;
  hud: CinematicHud;
  children?: ReactNode;
  /** Soft rain ambient (CSS only). */
  rain?: boolean;
  /** Extra atmosphere for polished demo. */
  motion?: boolean;
};

/**
 * Illustrated world plate + polished UI chrome.
 * Subtle 2.5D motion via CSS (camera drift, lamp, optional rain).
 */
export function CinematicSceneFrame({
  imageSrc,
  imageAlt,
  hud,
  children,
  rain = false,
  motion = true,
}: Props) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[oklch(0.14_0.02_250)] shadow-[0_28px_70px_oklch(0.15_0.03_250_/_0.55)]">
      <div className="relative aspect-[16/9] w-full overflow-hidden">
        <div className={`absolute inset-[-4%] ${motion ? "journey-cinematic-plate" : ""}`}>
          <div className={`absolute inset-0 ${motion ? "journey-cinematic-breathe" : ""}`}>
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 960px"
              className="object-cover object-[center_38%]"
            />
          </div>
        </div>

        {/* Warm lamp bloom (left) */}
        <div
          className={`pointer-events-none absolute inset-y-[8%] left-0 w-[42%] bg-[radial-gradient(ellipse_at_20%_55%,oklch(0.75_0.12_75_/_0.35),transparent_62%)] ${motion ? "journey-cinematic-lamp" : ""}`}
          aria-hidden
        />
        {/* Cool window light (right) */}
        <div
          className={`pointer-events-none absolute inset-y-[10%] right-0 w-[38%] bg-[radial-gradient(ellipse_at_80%_40%,oklch(0.55_0.08_250_/_0.28),transparent_65%)] ${motion ? "journey-cinematic-twinkle" : ""}`}
          aria-hidden
        />

        {rain ? (
          <div
            className={`pointer-events-none absolute inset-0 opacity-40 mix-blend-soft-light ${motion ? "journey-cinematic-rain" : ""}`}
            style={{
              backgroundImage:
                "repeating-linear-gradient(105deg, transparent 0 10px, oklch(0.9 0.02 220 / 0.07) 10px 11px), repeating-linear-gradient(100deg, transparent 0 14px, oklch(0.95 0.01 220 / 0.05) 14px 15px)",
              backgroundSize: "120px 120px, 90px 90px",
            }}
            aria-hidden
          />
        ) : null}

        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,oklch(0.12_0.02_250_/_0.5)_0%,transparent_26%,transparent_58%,oklch(0.1_0.02_250_/_0.78)_100%)]"
          aria-hidden
        />

        <div className="absolute left-3 top-3 right-3 z-10 flex flex-wrap items-start justify-between gap-2 sm:left-4 sm:top-4 sm:right-4">
          <p className="rounded-full bg-[oklch(0.1_0.02_250_/_0.75)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[oklch(0.88_0.04_85)] backdrop-blur-md">
            {hud.dayLabel}
          </p>
          <div className="rounded-2xl bg-[oklch(0.1_0.02_250_/_0.8)] px-3 py-2 text-right backdrop-blur-md">
            <p className="font-mono text-sm tabular-nums text-[oklch(0.96_0.02_90)] sm:text-base">
              {hud.cashLabel}
            </p>
            {hud.debtLabel ? (
              <p className="mt-0.5 font-mono text-[10px] tabular-nums text-[oklch(0.78_0.05_30)]">
                {hud.debtLabel}
              </p>
            ) : null}
          </div>
        </div>

        <figcaption className="absolute inset-x-0 bottom-0 z-10 px-3 pb-3 pt-12 sm:px-4 sm:pb-4">
          <p className="max-w-xl text-sm leading-snug text-[oklch(0.95_0.02_90)] sm:text-base">
            {hud.caption}
          </p>
        </figcaption>
      </div>
      {children}
    </figure>
  );
}

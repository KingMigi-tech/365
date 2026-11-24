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
  rain?: boolean;
  motion?: boolean;
};

/**
 * Illustrated world plate + UI chrome.
 * Subtle 2.5D: far/mid parallax layers, breathe, blink shutter, lamp, rain.
 * Money never painted into the artwork.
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
    <figure className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[oklch(0.12_0.02_250)] shadow-[0_28px_70px_oklch(0.12_0.03_250_/_0.6)]">
      <div className="relative aspect-[16/9] w-full overflow-hidden">
        {/* Far layer — room / window (slightly cropped + slower drift) */}
        <div
          className={`pointer-events-none absolute inset-[-6%] opacity-90 ${motion ? "journey-layer-far" : ""}`}
          aria-hidden
        >
          <Image
            src={imageSrc}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 960px"
            className="object-cover object-[center_30%] blur-[0.4px] scale-[1.02]"
            aria-hidden
          />
        </div>

        {/* Mid layer — character + table focus */}
        <div className={`absolute inset-[-3%] ${motion ? "journey-layer-mid" : ""}`}>
          <div className={`absolute inset-0 ${motion ? "journey-cinematic-breathe" : ""}`}>
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 960px"
              className="object-cover object-[center_42%]"
            />
          </div>
        </div>

        {/* Soft blink shutter across upper face band */}
        {motion ? (
          <div
            className="journey-cinematic-blink pointer-events-none absolute left-[18%] top-[22%] h-[18%] w-[28%] rounded-[50%] bg-[oklch(0.08_0.02_250)] mix-blend-multiply"
            aria-hidden
          />
        ) : null}

        <div
          className={`pointer-events-none absolute inset-y-[8%] left-0 w-[44%] bg-[radial-gradient(ellipse_at_18%_55%,oklch(0.78_0.13_75_/_0.38),transparent_64%)] ${motion ? "journey-cinematic-lamp" : ""}`}
          aria-hidden
        />
        <div
          className={`pointer-events-none absolute inset-y-[8%] right-0 w-[40%] bg-[radial-gradient(ellipse_at_82%_38%,oklch(0.55_0.09_250_/_0.32),transparent_66%)] ${motion ? "journey-cinematic-twinkle" : ""}`}
          aria-hidden
        />

        {rain ? (
          <div
            className={`pointer-events-none absolute inset-0 opacity-45 mix-blend-soft-light ${motion ? "journey-cinematic-rain" : ""}`}
            style={{
              backgroundImage:
                "repeating-linear-gradient(105deg, transparent 0 10px, oklch(0.92 0.02 220 / 0.08) 10px 11px), repeating-linear-gradient(100deg, transparent 0 14px, oklch(0.95 0.01 220 / 0.05) 14px 15px)",
              backgroundSize: "120px 120px, 90px 90px",
            }}
            aria-hidden
          />
        ) : null}

        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,oklch(0.1_0.02_250_/_0.52)_0%,transparent_24%,transparent_56%,oklch(0.08_0.02_250_/_0.82)_100%)]"
          aria-hidden
        />

        <div className="absolute left-3 top-3 right-3 z-10 flex flex-wrap items-start justify-between gap-2 sm:left-4 sm:top-4 sm:right-4">
          <p className="rounded-full bg-[oklch(0.08_0.02_250_/_0.78)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[oklch(0.9_0.04_85)] backdrop-blur-md">
            {hud.dayLabel}
          </p>
          <div className="rounded-2xl bg-[oklch(0.08_0.02_250_/_0.82)] px-3 py-2 text-right backdrop-blur-md">
            <p className="font-mono text-sm tabular-nums text-[oklch(0.97_0.02_90)] sm:text-base">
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
          <p className="max-w-xl text-sm leading-snug text-[oklch(0.96_0.02_90)] sm:text-base">
            {hud.caption}
          </p>
        </figcaption>
      </div>
      {children}
    </figure>
  );
}

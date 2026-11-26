"use client";

import type { CharacterExpression, LayerId, ResolvedScene } from "@/domain/life/visual/types";

type Props = {
  scene: ResolvedScene;
};

function has(layers: LayerId[], id: LayerId) {
  return layers.includes(id);
}

function Character({ expression }: { expression: CharacterExpression }) {
  const browY = expression === "worried" ? 78 : expression === "tired" ? 80 : 76;
  const mouth =
    expression === "relieved"
      ? "M118 108 Q128 116 138 108"
      : expression === "worried"
        ? "M118 112 Q128 106 138 112"
        : "M120 110 H136";

  return (
    <g aria-hidden>
      {/* Fixed player DNA — hair, skin tone, hoodie never change between scenes */}
      <ellipse cx="128" cy="168" rx="36" ry="10" fill="oklch(0.55 0.02 250 / 0.25)" />
      <path
        d="M104 150 Q128 130 152 150 L148 198 Q128 210 108 198 Z"
        fill="oklch(0.42 0.06 250)"
        stroke="oklch(0.28 0.04 250)"
        strokeWidth="2"
      />
      <circle cx="128" cy="96" r="28" fill="oklch(0.86 0.04 70)" stroke="oklch(0.35 0.03 50)" strokeWidth="2" />
      <path
        d="M102 90 Q128 58 154 90 Q148 78 128 74 Q108 78 102 90 Z"
        fill="oklch(0.28 0.04 50)"
      />
      <circle cx="118" cy="96" r="3" fill="oklch(0.25 0.02 50)" />
      <circle cx="138" cy="96" r="3" fill="oklch(0.25 0.02 50)" />
      <path d={`M112 ${browY} H122`} stroke="oklch(0.25 0.02 50)" strokeWidth="2" strokeLinecap="round" />
      <path d={`M134 ${browY} H144`} stroke="oklch(0.25 0.02 50)" strokeWidth="2" strokeLinecap="round" />
      <path d={mouth} fill="none" stroke="oklch(0.3 0.03 30)" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/** Layered Ledger Peeps stage — SVG only, no runtime generation. */
export function SceneStage({ scene }: Props) {
  const L = scene.activeLayers;

  return (
    <figure className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper)]">
      <svg
        viewBox="0 0 360 220"
        className="h-auto w-full"
        role="img"
        aria-label={scene.caption}
      >
        <defs>
          <linearGradient id="roomWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.92 0.02 85)" />
            <stop offset="100%" stopColor="oklch(0.86 0.025 80)" />
          </linearGradient>
          <linearGradient id="windowGlow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.75 0.08 220)" />
            <stop offset="100%" stopColor="oklch(0.55 0.1 250)" />
          </linearGradient>
        </defs>

        {has(L, "base_room") ? (
          <g>
            <rect width="360" height="220" fill="url(#roomWall)" />
            <rect x="0" y="170" width="360" height="50" fill="oklch(0.78 0.03 70)" />
            <rect
              x="248"
              y="36"
              width="72"
              height="88"
              rx="4"
              fill="url(#windowGlow)"
              stroke="oklch(0.4 0.03 250)"
              strokeWidth="3"
            />
            <line x1="284" y1="36" x2="284" y2="124" stroke="oklch(0.4 0.03 250)" strokeWidth="2" />
            <line x1="248" y1="80" x2="320" y2="80" stroke="oklch(0.4 0.03 250)" strokeWidth="2" />
            {/* Counter */}
            <rect x="24" y="148" width="200" height="14" rx="2" fill="oklch(0.62 0.04 60)" />
            <rect x="24" y="162" width="200" height="28" fill="oklch(0.5 0.03 55)" />
          </g>
        ) : null}

        {has(L, "kitchen_empty") ? (
          <g opacity={0.85}>
            <rect x="40" y="128" width="36" height="20" rx="2" fill="oklch(0.7 0.01 80)" stroke="oklch(0.45 0.02 70)" />
            <text x="58" y="142" textAnchor="middle" fontSize="8" fill="oklch(0.4 0.02 70)">
              empty
            </text>
          </g>
        ) : null}

        {has(L, "kitchen_stocked") ? (
          <g>
            <rect x="36" y="118" width="22" height="28" rx="2" fill="oklch(0.88 0.02 90)" stroke="oklch(0.4 0.03 70)" />
            <ellipse cx="72" cy="136" rx="10" ry="7" fill="oklch(0.75 0.12 85)" stroke="oklch(0.45 0.08 80)" />
            <circle cx="92" cy="138" r="8" fill="oklch(0.7 0.1 140)" stroke="oklch(0.4 0.06 140)" />
            <rect x="104" y="126" width="18" height="20" rx="2" fill="oklch(0.82 0.05 60)" stroke="oklch(0.45 0.04 55)" />
          </g>
        ) : null}

        {has(L, "rent_note") ? (
          <g>
            <rect x="150" y="120" width="48" height="26" rx="2" fill="oklch(0.95 0.03 95)" stroke="oklch(0.5 0.05 70)" />
            <text x="174" y="132" textAnchor="middle" fontSize="7" fill="oklch(0.35 0.04 40)">
              RENT $80
            </text>
            <text x="174" y="141" textAnchor="middle" fontSize="6" fill="oklch(0.45 0.05 30)">
              due soon
            </text>
          </g>
        ) : null}

        {has(L, "phone_dead") ? (
          <g>
            <rect x="210" y="128" width="18" height="28" rx="3" fill="oklch(0.25 0.02 250)" />
            <rect x="213" y="132" width="12" height="18" fill="oklch(0.18 0.01 250)" />
            <text x="219" y="168" textAnchor="middle" fontSize="6" fill="oklch(0.45 0.02 250)">
              4%
            </text>
          </g>
        ) : null}

        {has(L, "phone_alive") ? (
          <g>
            <rect x="210" y="128" width="18" height="28" rx="3" fill="oklch(0.3 0.04 250)" />
            <rect x="213" y="132" width="12" height="18" fill="oklch(0.72 0.12 195)" />
            <circle cx="228" cy="124" r="5" fill="oklch(0.7 0.15 145)" />
            <text x="219" y="168" textAnchor="middle" fontSize="6" fill="oklch(0.45 0.08 195)">
              signal
            </text>
          </g>
        ) : null}

        {has(L, "radio_present") ? (
          <g>
            <rect x="300" y="150" width="40" height="24" rx="3" fill="oklch(0.45 0.06 40)" stroke="oklch(0.3 0.04 40)" />
            <circle cx="314" cy="162" r="5" fill="oklch(0.7 0.02 80)" />
            <circle cx="328" cy="162" r="5" fill="oklch(0.7 0.02 80)" />
            <line x1="308" y1="150" x2="302" y2="138" stroke="oklch(0.3 0.03 40)" strokeWidth="2" />
          </g>
        ) : null}

        {has(L, "radio_gone") ? (
          <g opacity={0.55}>
            <rect
              x="300"
              y="150"
              width="40"
              height="24"
              rx="3"
              fill="none"
              stroke="oklch(0.5 0.02 40)"
              strokeDasharray="3 2"
            />
            <text x="320" y="166" textAnchor="middle" fontSize="7" fill="oklch(0.45 0.02 40)">
              pawned
            </text>
          </g>
        ) : null}

        {has(L, "base_turnstile") ? (
          <g>
            <rect width="360" height="220" fill="oklch(0.88 0.02 220)" />
            <rect x="0" y="160" width="360" height="60" fill="oklch(0.55 0.02 250)" />
            <rect x="0" y="160" width="360" height="4" fill="oklch(0.7 0.08 85)" />
            <rect x="40" y="40" width="120" height="100" fill="oklch(0.78 0.03 230)" stroke="oklch(0.4 0.04 250)" strokeWidth="2" />
            <text x="100" y="70" textAnchor="middle" fontSize="9" fill="oklch(0.35 0.04 250)">
              INDUSTRIAL
            </text>
            <text x="100" y="84" textAnchor="middle" fontSize="9" fill="oklch(0.35 0.04 250)">
              STRIP
            </text>
            <circle cx="300" cy="50" r="22" fill="oklch(0.85 0.08 85)" opacity={0.7} />
          </g>
        ) : null}

        {has(L, "fare_gate_closed") ? (
          <g>
            <rect x="200" y="100" width="16" height="60" fill="oklch(0.35 0.03 250)" />
            <rect x="260" y="100" width="16" height="60" fill="oklch(0.35 0.03 250)" />
            <rect x="216" y="118" width="44" height="8" fill="oklch(0.55 0.08 30)" />
            <text x="238" y="95" textAnchor="middle" fontSize="7" fill="oklch(0.4 0.05 30)">
              CLOSED
            </text>
          </g>
        ) : null}

        {has(L, "fare_gate_open") ? (
          <g>
            <rect x="200" y="100" width="16" height="60" fill="oklch(0.35 0.03 250)" />
            <rect x="280" y="100" width="16" height="60" fill="oklch(0.35 0.03 250)" />
            <rect x="216" y="108" width="8" height="44" fill="oklch(0.65 0.12 145)" />
            <text x="248" y="95" textAnchor="middle" fontSize="7" fill="oklch(0.4 0.1 145)">
              OPEN
            </text>
          </g>
        ) : null}

        {has(L, "bus_waiting") ? (
          <g>
            <rect x="280" y="70" width="64" height="36" rx="6" fill="oklch(0.55 0.1 145)" stroke="oklch(0.35 0.06 145)" />
            <rect x="288" y="78" width="20" height="14" rx="2" fill="oklch(0.85 0.04 220)" />
            <rect x="314" y="78" width="20" height="14" rx="2" fill="oklch(0.85 0.04 220)" />
            <circle cx="292" cy="108" r="6" fill="oklch(0.25 0.02 250)" />
            <circle cx="332" cy="108" r="6" fill="oklch(0.25 0.02 250)" />
          </g>
        ) : null}

        {has(L, "walk_path") ? (
          <g>
            <path
              d="M40 200 Q120 180 200 195 Q260 205 320 175"
              fill="none"
              stroke="oklch(0.7 0.04 85)"
              strokeWidth="6"
              strokeDasharray="8 6"
              strokeLinecap="round"
            />
            <text x="100" y="215" fontSize="7" fill="oklch(0.4 0.03 70)">
              70 min walk
            </text>
          </g>
        ) : null}

        {has(L, "parcel_stack") ? (
          <g>
            <rect x="48" y="130" width="28" height="22" fill="oklch(0.72 0.06 70)" stroke="oklch(0.4 0.04 60)" />
            <rect x="56" y="116" width="28" height="22" fill="oklch(0.68 0.07 55)" stroke="oklch(0.4 0.04 60)" />
            <rect x="64" y="102" width="28" height="22" fill="oklch(0.74 0.05 80)" stroke="oklch(0.4 0.04 60)" />
            <text x="70" y="158" textAnchor="middle" fontSize="6" fill="oklch(0.4 0.04 60)">
              parcels
            </text>
          </g>
        ) : null}

        {has(L, "sort_crate") ? (
          <g>
            <rect x="48" y="128" width="44" height="28" rx="2" fill="oklch(0.55 0.04 80)" stroke="oklch(0.35 0.03 70)" />
            <text x="70" y="146" textAnchor="middle" fontSize="7" fill="oklch(0.9 0.02 90)">
              SORT
            </text>
          </g>
        ) : null}

        {/* Phone props on turnstile scenes sit on the ledge */}
        {scene.locationId === "bus_turnstile_morning" && has(L, "phone_dead") ? (
          <g>
            <rect x="170" y="148" width="14" height="22" rx="2" fill="oklch(0.25 0.02 250)" />
            <rect x="172" y="151" width="10" height="14" fill="oklch(0.18 0.01 250)" />
          </g>
        ) : null}
        {scene.locationId === "bus_turnstile_morning" && has(L, "phone_alive") ? (
          <g>
            <rect x="170" y="148" width="14" height="22" rx="2" fill="oklch(0.3 0.04 250)" />
            <rect x="172" y="151" width="10" height="14" fill="oklch(0.72 0.12 195)" />
            <circle cx="184" cy="145" r="4" fill="oklch(0.7 0.15 145)" />
          </g>
        ) : null}

        {has(L, "character") ? <Character expression={scene.expression} /> : null}
      </svg>
      <figcaption className="border-t border-[var(--border)] px-3 py-2 text-xs text-[var(--ink-soft)]">
        <span className="font-medium text-[var(--ink)]">{scene.caption}</span>
        <span className="mt-0.5 block font-mono text-[10px] opacity-70">
          {scene.bindingId} · {scene.activeLayers.join(" · ")}
        </span>
      </figcaption>
    </figure>
  );
}

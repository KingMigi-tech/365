"use client";

import { CinematicSceneFrame } from "./CinematicSceneFrame";
import { getPlayerCharacter } from "@/domain/life/visual/characters";
import type { ResolvedScene } from "@/domain/life/visual/types";

type Props = {
  scene: ResolvedScene;
  dayLabel: string;
  cashLabel: string;
  debtLabel?: string;
};

/**
 * When a full environment plate is not ready yet, show the locked player portrait —
 * never the retired geometric SVG stage.
 */
export function PortraitFallback({ scene, dayLabel, cashLabel, debtLabel }: Props) {
  const player = getPlayerCharacter();
  return (
    <CinematicSceneFrame
      imageSrc={player.imageSrc}
      imageAlt={player.displayName}
      hud={{
        dayLabel,
        cashLabel,
        debtLabel,
        caption: `${scene.caption} (Scene art coming — same character.)`,
      }}
    />
  );
}

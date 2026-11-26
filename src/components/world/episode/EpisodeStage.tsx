"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { EPISODE_WINDOW, type EpisodeArtKey, type EpisodeWindowLayout } from "@/domain/life/episode/ep01";

/** One painting, with a shot transition and window-confined rain. No simulated eyelids/body. */
export function EpisodeStage({ imageSrc, framing = "wide", motion = true, artKey = "opening", windowLayout }: {
  imageSrc: string;
  framing?: "wide" | "reaction" | "phone";
  motion?: boolean;
  artKey?: EpisodeArtKey;
  windowLayout?: EpisodeWindowLayout;
}) {
  const [shown, setShown] = useState(imageSrc);
  const [shownKey, setShownKey] = useState(artKey);
  const [shownWindow, setShownWindow] = useState<EpisodeWindowLayout>(windowLayout ?? EPISODE_WINDOW[artKey]);
  useEffect(() => {
    let cancelled = false;
    const incoming = new window.Image();
    incoming.onload = () => {
      if (cancelled) return;
      setShown(imageSrc);
      setShownKey(artKey);
      setShownWindow(windowLayout ?? EPISODE_WINDOW[artKey]);
    };
    incoming.src = imageSrc;
    return () => { cancelled = true; };
  }, [imageSrc, artKey, windowLayout]);
  return <div className="episode-stage" data-motion={motion} data-art-key={shownKey} aria-hidden="true">
    <div key={`${shown}:${framing}:${shownKey}`} className={`episode-shot episode-shot--${framing}`}>
      <Image src={shown} alt="" fill sizes="100vw" priority unoptimized className="episode-painting" />
      <div className="episode-window" style={{
        left: shownWindow.left,
        top: shownWindow.top,
        width: shownWindow.width,
        height: shownWindow.height,
        right: "auto",
      }}>
        {Array.from({ length: 22 }, (_, i) => <i key={i} className="episode-raindrop" style={{
          left: `${(i * 37) % 100}%`, "--delay": `${-(i * .23)}s`, "--duration": `${.7 + (i % 5) * .17}s`,
        } as CSSProperties} />)}
      </div>
    </div>
    <div className="episode-shade" />
  </div>;
}

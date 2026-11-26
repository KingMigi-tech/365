"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";

/** One painting, with a shot transition and window-confined rain. No simulated eyelids/body. */
export function EpisodeStage({ imageSrc, framing = "wide", motion = true }: {
  imageSrc: string; framing?: "wide" | "reaction" | "phone"; motion?: boolean;
}) {
  const [shown, setShown] = useState(imageSrc);
  useEffect(() => {
    let cancelled = false;
    const incoming = new window.Image();
    incoming.onload = () => { if (!cancelled) setShown(imageSrc); };
    incoming.src = imageSrc;
    return () => { cancelled = true; };
  }, [imageSrc]);
  return <div className="episode-stage" data-motion={motion} aria-hidden="true">
    <div key={`${shown}:${framing}`} className={`episode-shot episode-shot--${framing}`}>
      <Image src={shown} alt="" fill sizes="100vw" priority unoptimized className="episode-painting" />
      <div className="episode-window" style={shown.includes("evening-food")
        ? { left: "55%", right: "auto", width: "24%", height: "48%" }
        : shown.includes("evening-phone") ? { width: "24%", height: "65%" } : undefined}>
        {Array.from({ length: 22 }, (_, i) => <i key={i} className="episode-raindrop" style={{
          left: `${(i * 37) % 100}%`, "--delay": `${-(i * .23)}s`, "--duration": `${.7 + (i % 5) * .17}s`,
        } as CSSProperties} />)}
      </div>
    </div>
    <div className="episode-shade" />
  </div>;
}

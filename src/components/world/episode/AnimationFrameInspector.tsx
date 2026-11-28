"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { animationAssets, animationPlacement, buildAnimationTracks, type AnimationAsset } from "./animation-tracks";

function statusLabel(asset: AnimationAsset) {
  if (asset.status === "available") return "AVAILABLE · review-only";
  if (asset.status === "provisional") return "PROVISIONAL · inactive";
  if (asset.status === "rejected") return "REJECTED";
  return "MISSING · needs drawing";
}

/** Side-by-side frame inspection with registration guides. Review only. */
export function AnimationFrameInspector() {
  const tracks = useMemo(() => buildAnimationTracks(), []);
  const inspectable = animationAssets.filter((a) => a.path);
  const [selected, setSelected] = useState(inspectable[0]?.id ?? "");
  const [guides, setGuides] = useState(true);
  const current = inspectable.find((a) => a.id === selected) ?? inspectable[0];
  return <section className="opening-review" aria-labelledby="frame-inspector-title" data-testid="animation-frame-inspector">
    <h2 id="frame-inspector-title">Character frame inspection</h2>
    <p>Side-by-side inventory of real files only. Missing anatomical drawings appear as empty slots — they are not simulated with CSS scale or unrelated pose swaps.</p>
    <div className="anim-track-board">
      {tracks.map((track) => <article key={track.id} className="anim-track-card" data-active={track.active}>
        <header>
          <h3>{track.label}</h3>
          <small>{track.active ? "ACTIVE in review playback" : "INACTIVE"}</small>
        </header>
        <ul>
          {track.frames.map((frame) => <li key={frame.id}>
            <button type="button" aria-pressed={selected === frame.id} disabled={!frame.path} onClick={() => frame.path && setSelected(frame.id)}>
              {frame.label}
            </button>
            <span>{statusLabel(frame)}</span>
          </li>)}
        </ul>
      </article>)}
    </div>
    <div className="anim-inspect-stage" data-guides={guides}>
      {current?.path ? <>
        <div className="anim-inspect-frame">
          <Image src={current.path} alt={current.label} fill sizes="(max-width:800px) 100vw, 50vw" unoptimized className="anim-inspect-image" />
          {guides && current.track === "blink" ? <div className="anim-anchor-guides" aria-hidden="true">
            <i style={{ left: `${(animationPlacement.eyePatch.x / 639) * 100}%`, top: `${(animationPlacement.eyePatch.y / 615) * 100}%`, width: `${(animationPlacement.eyePatch.width / 639) * 100}%`, height: `${(animationPlacement.eyePatch.height / 615) * 100}%` }} />
            <span>Eye patch guide</span>
          </div> : null}
        </div>
        <figcaption>
          <strong>{current.label}</strong>
          <p>{current.path}</p>
          <p>{statusLabel(current)}. Founder approval: none for new animation frames.</p>
        </figcaption>
      </> : <p>No file on disk for this slot.</p>}
    </div>
    <div className="opening-review-controls">
      <button type="button" aria-pressed={guides} onClick={() => setGuides((v) => !v)}>Registration guides {guides ? "on" : "off"}</button>
    </div>
  </section>;
}

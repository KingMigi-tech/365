"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { activeTrackIds, buildAnimationTracks } from "./animation-tracks";
import { OPENING_DURATION, openingSample } from "./opening-timeline";
import "./opening-animation.css";

/** Review-only renderer: Task 7 architecture preserved; tracks gate what may play. */
export function OpeningAnimationReview({ obstructed = false }: { obstructed?: boolean }) {
  const tracks = useMemo(() => buildAnimationTracks(), []);
  const activeTracks = useMemo(() => activeTrackIds(tracks), [tracks]);
  const blinkActive = activeTracks.includes("blink");
  const envActive = activeTracks.includes("environment");
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [manual, setManual] = useState<number | null>(null);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(true);
  const [assets, setAssets] = useState<{ room: HTMLImageElement; body: HTMLCanvasElement; eyes: HTMLCanvasElement[] } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    const visibility = () => setVisible(!document.hidden);
    sync(); visibility(); media.addEventListener("change", sync); document.addEventListener("visibilitychange", visibility);
    return () => { media.removeEventListener("change", sync); document.removeEventListener("visibilitychange", visibility); };
  }, []);
  useEffect(() => {
    let cancelled = false;
    const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });
    Promise.all([load("/journey-art/staging/episode01/apartment-clean-v1.png"), load("/journey-art/staging/episode01/player-blink-v1.png")]).then(([room, sheet]) => {
      const w = sheet.width / 2, h = sheet.height / 2;
      const body = document.createElement("canvas"); body.width = w; body.height = h;
      const ctx = body.getContext("2d")!; ctx.drawImage(sheet, 0, 0, w, h, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h);
      for (let i = 3; i < pixels.data.length; i += 4) if (pixels.data[i] < 180) pixels.data[i] = 0;
      ctx.putImageData(pixels, 0, 0);
      const eyes = [0, 1, 2].map(frame => {
        const patch = document.createElement("canvas"); patch.width = 150; patch.height = 58;
        const p = patch.getContext("2d")!;
        p.drawImage(sheet, (frame % 2) * w + 190 + (frame === 1 ? 1 : 0), Math.floor(frame / 2) * h + 182 + (frame === 2 ? 1 : 0), 150, 58, 0, 0, 150, 58);
        p.globalCompositeOperation = "destination-in";
        const mask = p.createRadialGradient(75, 29, 16, 75, 29, 76);
        mask.addColorStop(0, "white"); mask.addColorStop(.72, "white"); mask.addColorStop(1, "transparent");
        p.fillStyle = mask; p.fillRect(0, 0, 150, 58);
        return patch;
      });
      if (!cancelled) setAssets({ room, body, eyes });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, []);
  const playingActive = playing && visible && !reduced && !obstructed && !!assets && blinkActive && time < OPENING_DURATION;
  useEffect(() => {
    if (!playingActive) return;
    let last: number | null = null; let id = 0;
    const tick = (now: number) => {
      if (last !== null) clock.current = Math.min(OPENING_DURATION, clock.current + Math.min(80, now - last));
      last = now; setTime(clock.current);
      if (clock.current < OPENING_DURATION) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [playingActive]);
  const sample = openingSample(time);
  const frame = manual ?? (reduced || !blinkActive ? 0 : sample.frame);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d"); if (!ctx || !assets) return;
    ctx.clearRect(0, 0, 1672, 941);
    if (envActive) ctx.drawImage(assets.room, 0, 0, 1672, 941);
    if (!reduced && envActive) {
      ctx.save(); ctx.beginPath();
      ctx.moveTo(1468, 0); ctx.lineTo(1672, 0); ctx.lineTo(1672, 79); ctx.lineTo(1468, 124); ctx.closePath();
      ctx.moveTo(1468, 175); ctx.lineTo(1672, 130); ctx.lineTo(1672, 500); ctx.lineTo(1468, 500); ctx.closePath(); ctx.clip();
      ctx.strokeStyle = "rgba(178,211,234,.38)"; ctx.lineWidth = 1.4;
      for (let i = 0; i < 32; i++) { const x = 1460 + (i * 47) % 230, y = ((time * .3 + i * 37) % 610) - 60; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 28); ctx.stroke(); }
      ctx.restore();
    }
    ctx.save(); ctx.translate(610, 220); const ratio = 780 / assets.body.width; ctx.scale(ratio, ratio);
    ctx.drawImage(assets.body, 0, 0); if (blinkActive && frame) ctx.drawImage(assets.eyes[frame], 190, 182); ctx.restore();
    // Foreground table track is provisional/inactive — keep Task 7 room clip occlusion, not the unapproved gen layer.
    if (envActive) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, 630); ctx.lineTo(215, 710); ctx.lineTo(330, 704); ctx.lineTo(750, 832); ctx.lineTo(750, 941); ctx.lineTo(0, 941); ctx.closePath(); ctx.clip(); ctx.drawImage(assets.room, 0, 0, 1672, 941); ctx.restore();
    }
  }, [assets, frame, reduced, time, blinkActive, envActive]);
  const seek = (ms: number) => { clock.current = ms; setTime(ms); setPlaying(false); setManual(null); };
  return <section className="opening-review" aria-labelledby="opening-review-title">
    <h2 id="opening-review-title">Opening movement study</h2>
    <p>Unapproved review prototype on Task 7 architecture. Active tracks: {activeTracks.join(", ") || "none"}. Breathing, gaze, head and expression tracks stay off until real drawings exist.</p>
    <ul className="anim-track-status" data-testid="animation-track-status">
      {tracks.map((track) => <li key={track.id} data-track={track.id} data-active={track.active}>
        <strong>{track.label}</strong>: {track.active ? "active" : `inactive (${track.missingIds.join(", ") || track.frames.map((f) => f.status).join(", ")})`}
      </li>)}
    </ul>
    <div className="opening-review-stage" data-testid="opening-animation" data-frame={frame} data-active={playingActive} data-time={Math.round(time)} data-blink={blinkActive} data-environment={envActive}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!assets && <img src="/journey-art/scenes/a01-room-rent-worry.jpg" alt="Static opening apartment fallback" />}
      <canvas ref={canvas} width={1672} height={941} hidden={!assets} role="img" aria-label="Stationary apartment with the protagonist blinking; no breathing or head turn is simulated" />
      <span className="opening-review-label">REVIEW ONLY · {failed ? "Static fallback" : sample.phase}</span>
    </div>
    <div className="opening-review-message" aria-live="polite">{sample.message ? "Landlord · Room share reminder (review cue only; no saved bill is read)" : "Quiet opening · waiting for the phone"}</div>
    <div className="opening-review-controls">
      <button disabled={reduced || !assets || obstructed || !blinkActive} onClick={() => { if (time >= OPENING_DURATION) { clock.current = 0; setTime(0); } setManual(null); setPlaying(!playing || time >= OPENING_DURATION); }}>{playingActive ? "Pause sequence" : "Play sequence"}</button>
      <button onClick={() => seek(0)}>Reset sequence</button>
      <button onClick={() => seek(OPENING_DURATION)}>Skip to choice preview</button>
      {["Open eyes", "Half blink", "Closed eyes"].map((name, index) => <button key={name} aria-pressed={manual === index} disabled={!blinkActive} onClick={() => { setPlaying(false); setManual(index); }}>{name}</button>)}
    </div>
    <label>Inspect sequence <input aria-label="Inspect sequence" type="range" min={0} max={OPENING_DURATION} step={10} value={time} onChange={event => seek(Number(event.target.value))} /></label>
    <p>{reduced ? "Reduced motion: static composition. Manual frame inspection and skip remain available." : "Two 180 ms blinks in a nine-second study. No camera, body scaling or pose-cut animation. Missing anatomy is held still and labeled."}</p>
    {sample.ready && <div className="opening-review-choices" data-testid="review-choice-preview"><strong>Choice interface ready — preview only</strong><p>Phone · Food · Radio. No decision is selected and no save is read or written.</p></div>}
  </section>;
}

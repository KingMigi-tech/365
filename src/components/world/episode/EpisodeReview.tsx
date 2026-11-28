"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { EPISODE_ART } from "@/domain/life/episode/ep01";
import "./review.css";
import { AnimationFrameInspector } from "./AnimationFrameInspector";
import { OpeningAnimationReview } from "./OpeningAnimationReview";

const frames = [
  { title: "01 · Opening apartment", src: EPISODE_ART.opening, text: "Hold the wide shot. The lamp, the room, the pressure. Player advances two lines.", status: "Opening reference · historical demo approval" },
  { title: "02 · Incoming message", src: EPISODE_ART.opening, text: "The same apartment. A message outside the painting reads the actual saved rent amount and day.", status: "Reuses opening reference" },
  { title: "03 · Reaction", src: EPISODE_ART.opening, text: "A closer framing. Current gameplay holds the still; blink and reaction studies below remain experimental.", status: "Camera crop, not character acting" },
  { title: "04 · Your choice", src: EPISODE_ART.opening, text: "Phone, food, or radio. No timer. Every choice goes through the Life Engine exactly once.", status: "Three actual engine actions" },
  { title: "05a · Phone", src: EPISODE_ART.phone, text: "Founder-approved phone-v2 derivative. Illuminated phone, no groceries. Wired to the phone path in Episode 01.", status: "APPROVED · phone-v2 · gameplay" },
  { title: "05b · Food", src: EPISODE_ART.food, text: "Founder-approved food-v2 derivative. Staples on the table, dark phone. Wired to the food path in Episode 01.", status: "APPROVED · food-v2 · gameplay" },
  { title: "05c · Pawn", src: EPISODE_ART.pawn, text: "Founder-approved pawn-v3 derivative. Radio absent, dark phone, lowered-hand pose. Wired to the pawn path in Episode 01.", status: "APPROVED · pawn-v3 · gameplay" },
];

export function EpisodeReview() {
  const [playing, setPlaying] = useState(true);
  const [frame, setFrame] = useState(0);
  const [environment, setEnvironment] = useState(true);
  return <div className="episode-review">
    <header><Link href="/world/episode">Play Episode 01</Link><span>PRODUCTION REVIEW · 26 NOV 2026</span></header>
    <section className="review-intro"><p>THE JOURNEY / EPISODE 01</p><h1>The Last Hundred</h1>
      <p>A playable story with founder-approved consequence plates for phone, food and pawn. Motion studies on this page remain experimental and are not production-ready. This page does not read or change your save.</p>
    </section>
    <OpeningAnimationReview />
    <AnimationFrameInspector />
    <h2>Visual storyboard</h2>
    <div className="review-storyboard">{frames.map((f, i) => <figure key={f.title}>
      <div className={`review-thumb ${i === 2 ? "review-thumb--reaction" : ""}`}><Image src={f.src} alt={f.title} fill sizes="(max-width:650px) 100vw, 50vw" />
        {i === 1 && <span className="review-message">LANDLORD<br />Room share reminder</span>}
        {i === 3 && <div className="review-choice-preview"><span>Phone</span><span>Food</span><span>Radio</span></div>}
      </div><figcaption><h3>{f.title}</h3><p>{f.text}</p><small>{f.status}</small></figcaption>
    </figure>)}</div>
    <p className="review-coda">All three approved branches continue through rent, a rent consequence, and sleep or scouting. The closing scene preserves the chosen branch. No new episode content has been added.</p>
    <section aria-labelledby="motion-title" className="review-motion-section">
      <p className="review-kicker">STILL EXPERIMENTAL · NOT APPROVED</p><h2 id="motion-title">A blink is a drawing, not a zoom.</h2>
      <p>Blink/reaction sheet, clean background, anatomical breathing, head movements and hand gestures remain review-only. They are not founder-approved for gameplay and are not production-ready character animation.</p>
      <div className="review-motion" data-testid="motion-study" data-playing={playing} data-environment={environment}>
        <Image src="/journey-art/staging/episode01/apartment-clean-v1.png" alt="Clean apartment background, based on the opening reference" fill sizes="100vw" />
        <div className="review-rain" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, "--delay": `${-i * .17}s`, "--speed": `${.7 + (i % 5) * .13}s` } as CSSProperties} />)}</div>
        <div className="review-character" data-frame={frame} data-testid="character-sprite" role="img" aria-label={playing ? "Protagonist performing a frame-based blink" : ["Worried, eyes open", "Eyelids half closed", "Eyelids closed", "Attentive reaction, changed gaze"][frame]} />
        <span className="review-motion-badge">EXPERIMENTAL · NOT APPROVED</span>
      </div>
      <div className="review-controls">
        <button aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>{playing ? "Pause blink" : "Play blink"}</button>
        <button aria-pressed={environment} onClick={() => setEnvironment((p) => !p)}>Window rain {environment ? "on" : "off"}</button>
        {["Eyes open", "Half closed", "Eyes closed", "Reaction pose"].map((label, i) => <button key={label} aria-pressed={!playing && frame === i} onClick={() => { setPlaying(false); setFrame(i); }}>{label}</button>)}
      </div>
      <p className="review-limit">This proves frame replacement and independent environmental motion only. The sheet has registration shifts and edge artifacts. Breathing, hand gestures, foreground occlusion and complex-action clips remain unproduced. Reduced motion disables the loops. Do not treat this prototype as shipped animation.</p>
    </section>
    <section className="review-decision"><h2>Approval status</h2>
      <p><strong>Approved for gameplay (26 Nov 2026):</strong> phone-v2, food-v2, pawn-v3 — exact masters and hashes in <code>docs/EPISODE_01_ART_APPROVAL.md</code>.</p>
      <p><strong>Still experimental / review-only:</strong> blink extracts, apartment-clean-v1, provisional foreground table attempt, rejected seated-matte JPEG attempt.</p>
      <p><strong>Missing drawings (not faked):</strong> seated character matte with true alpha, breathing ×3, gaze ×5, head ×5, worried expression. See <code>docs/EPISODE_CHARACTER_ANIMATION_SPEC.md</code>.</p>
    </section>
    <footer><Link href="/world/episode">Return to Episode 01</Link><span>Local review · no automatic deploy</span></footer>
  </div>;
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { EPISODE_ART } from "@/domain/life/episode/ep01";
import "./review.css";

const frames = [
  { title: "01 · Opening apartment", src: EPISODE_ART.opening, text: "Hold the wide shot. The lamp, the room, the pressure. Player advances two lines.", status: "Opening reference · approval recorded in repository" },
  { title: "02 · Incoming message", src: EPISODE_ART.opening, text: "The same apartment. A message outside the painting reads the actual saved rent amount and day.", status: "Reuses opening reference" },
  { title: "03 · Reaction", src: EPISODE_ART.opening, text: "A closer framing. Current gameplay holds the still; the blink and reaction study below awaits approval.", status: "Camera crop, not character acting" },
  { title: "04 · Your choice", src: EPISODE_ART.opening, text: "Phone, food, or radio. No timer. Every choice goes through the Life Engine exactly once.", status: "Three actual engine actions" },
  { title: "05a · Phone", src: "/journey-art/staging/episode01/phone-v2.png", text: "The same room and long sleeves. A lit phone, no groceries. This reference edit awaits approval; gameplay still uses the historical demo plate.", status: "NEW REVIEW ART · phone-v2 · no founder approval" },
  { title: "05b · Food", src: "/journey-art/staging/episode01/food-v2.png", text: "Staples on the original table, a dark phone. The same apartment composition. Gameplay still uses the historical demo plate.", status: "NEW REVIEW ART · food-v2 · no founder approval" },
  { title: "05c · Pawn", src: "/journey-art/staging/episode01/pawn-v3.png", text: "A lowered hand, a quieter room. The dark phone is restored in this revision. Gameplay holds the opening until approved.", status: "NEW REVIEW ART · pawn-v3 · no founder approval" },
];

export function EpisodeReview() {
  const [playing, setPlaying] = useState(true);
  const [frame, setFrame] = useState(0);
  const [environment, setEnvironment] = useState(true);
  return <div className="episode-review">
    <header><Link href="/world/episode">Play Episode 01</Link><span>PRODUCTION REVIEW · 25 NOV 2026</span></header>
    <section className="review-intro"><p>THE JOURNEY / EPISODE 01</p><h1>The Last Hundred</h1>
      <p>A playable story, and the art needed to bring it to life. New material on this page is awaiting founder review. This page does not read or change your save.</p>
    </section>
    <h2>Visual storyboard</h2>
    <div className="review-storyboard">{frames.map((f, i) => <figure key={f.title}>
      <div className={`review-thumb ${i === 2 ? "review-thumb--reaction" : ""}`}><Image src={f.src} alt={f.title} fill sizes="(max-width:650px) 100vw, 50vw" />
        {i === 1 && <span className="review-message">LANDLORD<br />Room share reminder</span>}
        {i === 3 && <div className="review-choice-preview"><span>Phone</span><span>Food</span><span>Radio</span></div>}
      </div><figcaption><h3>{f.title}</h3><p>{f.text}</p><small>{f.status}</small></figcaption>
    </figure>)}</div>
    <p className="review-coda">All three branches continue through rent, a rent consequence, and sleep or scouting. The closing scene preserves the chosen branch. No new episode content has been added.</p>
    <section aria-labelledby="motion-title" className="review-motion-section">
      <p className="review-kicker">SMALL MOTION PROOF / UNAPPROVED ART</p><h2 id="motion-title">A blink is a drawing, not a zoom.</h2>
      <p>Three distinct eyelid drawings on a transparent character layer. A fourth drawing changes his gaze and expression. The apartment stays still. Rain moves independently inside the window.</p>
      <div className="review-motion" data-testid="motion-study" data-playing={playing} data-environment={environment}>
        <Image src="/journey-art/staging/episode01/apartment-clean-v1.png" alt="Clean apartment background, based on the opening reference" fill sizes="100vw" />
        <div className="review-rain" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, "--delay": `${-i * .17}s`, "--speed": `${.7 + (i % 5) * .13}s` } as CSSProperties} />)}</div>
        <div className="review-character" data-frame={frame} data-testid="character-sprite" role="img" aria-label={playing ? "Protagonist performing a frame-based blink" : ["Worried, eyes open", "Eyelids half closed", "Eyelids closed", "Attentive reaction, changed gaze"][frame]} />
        <span className="review-motion-badge">REFERENCE EDIT STUDY · NOT APPROVED</span>
      </div>
      <div className="review-controls">
        <button aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>{playing ? "Pause blink" : "Play blink"}</button>
        <button aria-pressed={environment} onClick={() => setEnvironment((p) => !p)}>Window rain {environment ? "on" : "off"}</button>
        {["Eyes open", "Half closed", "Eyes closed", "Reaction pose"].map((label, i) => <button key={label} aria-pressed={!playing && frame === i} onClick={() => { setPlaying(false); setFrame(i); }}>{label}</button>)}
      </div>
      <p className="review-limit">This proves frame replacement and independent environmental motion. The sheet has small registration shifts and edge artifacts; it needs cleanup. The reaction is a pose cut, not a smooth head turn. Breathing, hand gestures, foreground occlusion and complex-action clips remain unproduced. Reduced motion disables the loops.</p>
    </section>
    <section className="review-decision"><h2>Production recommendation</h2><p>Keep one clean apartment background, export registered character frames and foreground objects, and play short frame sequences for blinks and reactions. Use pre-rendered clips only for actions that need them. No Rive or Live2D dependency is installed.</p><p>The new sheet, clean plate and pawn revision need asset-specific founder review before gameplay use. Existing demo approval does not approve these files.</p></section>
    <footer><Link href="/world/episode">Return to Episode 01</Link><span>Local prototype · no deployment</span></footer>
  </div>;
}

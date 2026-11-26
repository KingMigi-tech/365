"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { formatMoneyMinor } from "@/domain/life/ledger";
import { advanceEpisode, chooseEpisode, episodePosition, OPENING_ART } from "@/domain/life/episode/ep01";
import { exportWorldJson, readWorldState, switchWorldScenario, updateWorldState } from "@/domain/life/store";
import { useWorldStore } from "@/domain/life/use-world-store";
import { WORLD_STORE_KEY, type LifeState } from "@/domain/life/types";
import { EpisodeStage } from "./EpisodeStage";
import "./episode.css";

const subscribeReady = () => () => {};
const clientReady = () => true;
const serverReady = () => false;
function subscribeMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Dialogue({ text, instant, onAdvance, nextRef }: {
  text: string; instant: boolean; onAdvance: () => void; nextRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const [visible, setVisible] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const complete = instant || revealed || visible >= text.length;
  useEffect(() => {
    if (complete) return;
    const timer = window.setInterval(() => setVisible((n) => Math.min(text.length, n + 2)), 30);
    return () => window.clearInterval(timer);
  }, [text.length, complete]);
  return <>
    <p className="episode-dialogue" aria-live="polite" aria-atomic="true">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{complete ? text : text.slice(0, visible)}<span className="episode-unrevealed">{complete ? "" : text.slice(visible)}</span></span>
    </p>
    <button ref={nextRef} className="episode-continue" onClick={() => complete ? onAdvance() : setRevealed(true)}>
      {complete ? "Continue" : "Show full line"}<span aria-hidden="true">↵</span>
    </button>
  </>;
}

function Books({ life, onClose, onExport }: { life: LifeState; onClose: () => void; onExport: () => void }) {
  return <>
    <div className="episode-books-heading"><h2>Life behind the scene</h2><button onClick={onClose}>Close records</button></div>
    <p>World day {life.world.simulatedDay} · Fictional balances</p>
    <dl className="episode-balances">
      <div><dt>Cash</dt><dd>{formatMoneyMinor(life.cashMinor)}</dd></div>
      <div><dt>Savings</dt><dd>{formatMoneyMinor(life.savingsMinor)}</dd></div>
      <div><dt>Debt principal</dt><dd>{formatMoneyMinor(life.player.debtMinor)}</dd></div>
    </dl>
    <h3>Next recorded obligation</h3>
    <p>{life.player.nextBillLabel} · {formatMoneyMinor(life.player.nextBillAmountMinor)} · Day {life.player.nextBillDay}</p>
    <p>Energy {life.player.energy} · Reputation {life.player.reputation} · Available hours {life.player.hoursAvailableToday}</p>
    <details><summary>Why this happened</summary><p>{life.lastExplanation?.headline}</p><ul>{life.lastExplanation?.details.map((d) => <li key={d}>{d}</li>)}</ul></details>
    <details><summary>Account records ({life.ledger.length})</summary><ol className="episode-ledger">{[...life.ledger].reverse().map((entry) =>
      <li key={entry.id}><span>Day {entry.simulatedDay} · {entry.memo}<small>{entry.debitAccountId} → {entry.creditAccountId}</small></span><strong>{formatMoneyMinor(entry.amountMinor)}</strong></li>)}</ol></details>
    <details><summary>Decision history</summary><ol>{life.history.map((h, i) => <li key={`${h.eventId}:${i}`}>Day {h.day} · {h.choiceId}</li>)}</ol></details>
    <button onClick={onExport}>Download save</button><Link href="/settings">Backup and restore settings</Link>
  </>;
}

export function EpisodePlayer() {
  const life = useWorldStore();
  const ready = useSyncExternalStore(subscribeReady, clientReady, serverReady);
  const systemReduced = useSyncExternalStore(subscribeMotion, reducedMotion, () => true);
  const [pausedMotion, setPausedMotion] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booksOpen, setBooksOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const booksButton = useRef<HTMLButtonElement>(null);
  const motion = !systemReduced && !pausedMotion;
  const position = life ? episodePosition(life) : null;
  const beat = position?.beat;
  const line = beat?.lines[position?.lineIndex ?? 0];

  const act = useCallback((fn: (s: LifeState) => LifeState) => {
    try { updateWorldState(fn); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : "The save could not be written. Your last saved scene is unchanged."); }
  }, []);
  const skip = useCallback(() => act((s) => advanceEpisode(s, true)), [act]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (booksOpen || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if ((e.target as HTMLElement)?.closest("button, a, input, textarea, select, summary, [contenteditable]")) return;
      if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); nextRef.current?.click(); }
      if (e.code === "KeyS") { e.preventDefault(); skip(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [booksOpen, skip]);

  function begin() {
    try {
      // Never reset a legacy, corrupt, or concurrently created save by entering a route.
      if (readWorldState() || localStorage.getItem(WORLD_STORE_KEY)) throw new Error("A Journey save already exists. Open Life or backup settings to manage it.");
      switchWorldScenario("connected_lives", { displayName: "Player" });
      setError(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not start the episode."); }
  }
  function downloadSave() {
    try {
      const url = URL.createObjectURL(new Blob([exportWorldJson()], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "journey-episode-01.json"; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not export save."); }
  }

  function playFeaturedStory() {
    try { switchWorldScenario("connected_lives"); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not open the story."); }
  }

  return <div className="episode-player" data-testid="episode-player" data-beat={beat?.id ?? "title"} data-motion={motion}>
    <EpisodeStage
      imageSrc={beat?.imageSrc ?? OPENING_ART}
      framing={beat?.framing}
      motion={motion && !booksOpen}
      artKey={beat?.artKey ?? "opening"}
      windowLayout={beat?.windowLayout}
    />
    <header className="episode-header">
      <Link href="/world" className="episode-brand">The Journey<span>CONNECTED LIVES</span></Link>
      <nav aria-label="Episode controls">
        <button aria-pressed={pausedMotion || systemReduced} onClick={() => setPausedMotion((s) => !s)} disabled={systemReduced}>
          {systemReduced ? "Reduced motion" : pausedMotion ? "Resume motion" : "Pause motion"}
        </button>
        {life && <button ref={booksButton} aria-haspopup="dialog" onClick={() => { dialog.current?.showModal(); setBooksOpen(true); }}>Records</button>}
        <Link href="/world/records">Records &amp; saved lives</Link>
        <Link href="/">Save &amp; exit</Link>
      </nav>
    </header>
    <div className="episode-scene-heading">
      <p className="episode-eyebrow">EPISODE 01 <span>/</span> THE LAST HUNDRED</p>
      {beat && <p className="episode-location">Room share · World day {life?.world.simulatedDay}</p>}
    </div>
    {beat?.message && <aside className="episode-message" aria-label="Incoming landlord message"><span>LANDLORD · MESSAGE</span><p>{beat.message}</p></aside>}
    <section className={`episode-story ${beat?.kind === "choice" ? "episode-story--choices" : ""}`} aria-label="Episode scene">
      {error && <p role="alert" className="episode-error">{error}</p>}
      {!ready ? <p role="status">Opening The Journey…</p> : !life ? <div className="episode-title">
        <p className="episode-eyebrow">ONE ROOM. THREE WAYS THROUGH.</p><h1>The Last<br />Hundred</h1>
        <p>The city keeps moving.<br />Tonight, you decide what matters most.</p>
        <button className="episode-primary" onClick={begin}>Begin episode</button>
        <Link href="/world/episode/review">Storyboard & motion review</Link>
      </div> : !beat ? <div className="episode-title">
        <p className="episode-eyebrow">FEATURED STORY · CONNECTED LIVES</p>
        <h1>The Last<br />Hundred</h1>
        <p>One room. Three ways through.</p>
        <button className="episode-primary" onClick={playFeaturedStory}>Play The Last Hundred</button>
        <Link href="/world/records">Return to your saved life</Link>
        <p className="episode-save-note">Your life is saved.</p>
      </div> : beat.kind === "end" ? <div className="episode-title">
        <p className="episode-eyebrow">EPISODE COMPLETE</p><h1>The Last Hundred</h1><p>What you chose stays with you.</p>
        <Link className="episode-primary" href="/world/records">Continue your life</Link><button onClick={downloadSave}>Download save</button>
      </div> : <>
        <div className="episode-beat-heading"><p className="episode-eyebrow">{line?.speaker ?? "YOUR CHOICE"}</p><span>{String(beat.scene).padStart(2, "0")} / 05</span></div>
        {beat.kind === "choice" ? <>
          <h1 className="episode-choice-title">{beat.title}</h1>
          <div className="episode-choices">{life.activeEvent?.choices.map((choice, i) => {
            const disabled = life.cashMinor < choice.costMinor || life.player.hoursAvailableToday < choice.hoursCost;
            return <button key={choice.id} disabled={disabled} data-choice={choice.id} onClick={() => act((s) => chooseEpisode(s, choice.id, life.narrative.nodeId!))}>
              <span className="episode-choice-number">0{i + 1}</span><strong>{choice.label}</strong><span>{disabled ? "Not enough cash or time." : choice.summary}</span>
            </button>;
          })}</div>
        </> : line && <Dialogue key={`${beat.id}:${position!.lineIndex}`} text={line.text} instant={!motion || booksOpen} onAdvance={() => act(advanceEpisode)} nextRef={nextRef} />}
      </>}
    </section>
    <footer className="episode-footer">
      <span>{life ? error ? "Save needs attention" : "Progress saved on this device" : "A story shaped by your choices"}</span>
      {beat?.kind === "dialogue" && <button onClick={skip}>Skip dialogue</button>}
    </footer>
    <dialog ref={dialog} className="episode-books" onClose={() => { setBooksOpen(false); booksButton.current?.focus(); }}>
      {life && <Books life={life} onClose={() => dialog.current?.close()} onExport={downloadSave} />}
    </dialog>
  </div>;
}

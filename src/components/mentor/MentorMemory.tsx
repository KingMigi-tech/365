"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  MEMORY_CONSENT_VERSION,
  getBrowserMemoryStore,
  type MemoryExport,
  type MemoryRecord,
} from "@/lib/mentor/memory";

const emptySubscribe = () => () => {};

export function MentorMemory() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  if (!mounted) {
    return <div className="mentor-memory" aria-label="Mentor memory">
      <p className="mentor-eyebrow">MEMORY</p>
      <p className="mentor-footnote">Guest memory lasts only for this page session.</p>
    </div>;
  }
  return <MentorMemoryClient />;
}

function MentorMemoryClient() {
  const store = getBrowserMemoryStore();
  store.purgeExpired();
  const initial = store.getEnvelope();
  const [envelope, setEnvelope] = useState(initial);
  const [records, setRecords] = useState<MemoryRecord[]>(initial.consent ? store.listActive(initial.subjectId) : []);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [goal, setGoal] = useState("");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate">(() => initial.records.find(record => record.key === "preference.difficulty" && !record.deletedAt && !record.supersededBy)?.summary === "intermediate" ? "intermediate" : "beginner");
  const [message, setMessage] = useState<string | null>(null);

  function refresh() {
    const next = store.getEnvelope();
    setEnvelope(next);
    const active = next.consent ? store.listActive(next.subjectId) : [];
    setRecords(active);
    const savedDifficulty = active.find(record => record.key === "preference.difficulty")?.summary;
    setDifficulty(savedDifficulty === "intermediate" ? "intermediate" : "beginner");
    store.purgeExpired();
  }

  useEffect(() => {
    const update = () => {
      const next = store.getEnvelope();
      setEnvelope(next);
      const active = next.consent ? store.listActive(next.subjectId) : [];
      setRecords(active);
      const savedDifficulty = active.find(record => record.key === "preference.difficulty")?.summary;
      setDifficulty(savedDifficulty === "intermediate" ? "intermediate" : "beginner");
      store.purgeExpired();
    };
    window.addEventListener("storage", update);
    window.addEventListener("mentor-memory-changed", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("mentor-memory-changed", update);
    };
  }, [store]);

  function enable() {
    store.enableConsent();
    setMessage("Memory is on. Only structured facts are kept for this page session — not full chat transcripts.");
    refresh();
  }

  function erase() {
    store.revokeAndErase();
    setMessage("All Mentor memories were erased and consent was withdrawn.");
    refresh();
  }

  function download(exported: MemoryExport) {
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `journey-mentor-memory-${exported.subjectId.slice(0, 8)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!envelope.consent?.enabled) {
    return <div className="mentor-memory" aria-label="Mentor memory">
      <p className="mentor-eyebrow">MEMORY</p>
      <p className="mentor-footnote">Off by default. When enabled, the Mentor can remember goals, preferences, lessons you studied here, quiz patterns and topic digests for this page session — never full chat transcripts, and never your Academy, Lab or Life saves.</p>
      <button type="button" className="mentor-memory-action" onClick={enable}>Enable Mentor memory</button>
      {message && <p className="mentor-footnote" role="status">{message}</p>}
      <p className="mentor-footnote">Consent version {MEMORY_CONSENT_VERSION}. Guest memory clears when this page closes or reloads. Persistent memory requires verified account sign-in and is currently unavailable.</p>
    </div>;
  }

  return <div className="mentor-memory" aria-label="Mentor memory">
    <div className="mentor-memory-heading">
      <p className="mentor-eyebrow">MEMORY · ON</p>
      <div className="mentor-memory-tools">
        <button type="button" onClick={() => download(store.export(envelope.subjectId))}>Export</button>
        <button type="button" onClick={erase}>Erase all</button>
      </div>
    </div>
    {message && <p className="mentor-footnote" role="status">{message}</p>}
    <form className="mentor-memory-form" onSubmit={event => {
      event.preventDefault();
      if (!goal.trim()) return;
      try { store.remember(envelope.subjectId, {
        kind: "goal",
        key: `goal.${goal.trim().toLowerCase().slice(0, 40).replace(/\s+/g, "-")}`,
        summary: goal.trim().slice(0, 500),
        tags: ["goal"],
        confidence: 1,
        provenance: { source: "learner" },
        expiresAt: null,
      });
      } catch (error) { setMessage(error instanceof Error ? error.message : "Memory could not be saved."); return; }
      setGoal("");
      refresh();
    }}>
      <label htmlFor="mentor-memory-goal">Learning goal</label>
      <div className="mentor-memory-row">
        <input id="mentor-memory-goal" value={goal} onChange={event => setGoal(event.target.value)} maxLength={160} placeholder="e.g. Understand diversification" />
        <button type="submit">Add goal</button>
      </div>
    </form>
    <form className="mentor-memory-form" onSubmit={event => {
      event.preventDefault();
      store.remember(envelope.subjectId, {
        kind: "preference",
        key: "preference.difficulty",
        summary: difficulty,
        tags: ["preference"],
        confidence: 1,
        provenance: { source: "learner" },
        expiresAt: null,
      });
      refresh();
    }}>
      <label htmlFor="mentor-memory-difficulty">Difficulty preference</label>
      <div className="mentor-memory-row">
        <select id="mentor-memory-difficulty" value={difficulty} onChange={event => setDifficulty(event.target.value as "beginner" | "intermediate")}>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
        </select>
        <button type="submit">Save preference</button>
      </div>
    </form>
    {!records.length && <p className="mentor-footnote">No active memories yet. Ask questions or add a goal.</p>}
    <ul className="mentor-memory-list">
      {records.map(record => <li key={record.id}>
        <p><strong>{record.kind}</strong> · {record.summary}</p>
        <p className="mentor-footnote">Confidence {(record.confidence * 100).toFixed(0)}% · {record.provenance.source} · updated {record.updatedAt.slice(0, 10)}</p>
        <div className="mentor-memory-row">
          <input aria-label={`Correct ${record.kind}`} value={drafts[record.id] ?? record.summary}
            onChange={event => setDrafts(values => ({ ...values, [record.id]: event.target.value }))} maxLength={500} />
          <button type="button" onClick={() => {
            const summary = (drafts[record.id] ?? record.summary).trim();
            if (!summary) return;
            try { store.correct(envelope.subjectId, record.id, summary); }
            catch (error) { setMessage(error instanceof Error ? error.message : "Memory could not be corrected."); return; }
            setDrafts(values => { const next = { ...values }; delete next[record.id]; return next; });
            refresh();
          }}>Correct</button>
          <button type="button" onClick={() => { store.delete(envelope.subjectId, record.id); refresh(); }}>Delete</button>
        </div>
      </li>)}
    </ul>
  </div>;
}

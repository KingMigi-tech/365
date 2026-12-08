"use client";

import { useState, type FormEvent } from "react";

export function MentorFeedbackForm(props: {
  enabled: boolean;
  question?: string;
  responseSummary?: string;
  knowledgeId?: string | null;
  surface: "academy" | "lab" | "life" | "other";
}) {
  const [kind, setKind] = useState<"incorrect" | "incomplete" | "unhelpful" | "privacy_concern" | "other">("unhelpful");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  if (!props.enabled) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!props.question || !props.responseSummary || status === "sending") return;
    setStatus("sending");
    try {
      const response = await fetch("/api/mentor/feedback", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surface: props.surface,
          kind,
          question: props.question,
          mentorResponseSummary: props.responseSummary.slice(0, 2000),
          userNote: note.trim() || "No extra detail provided.",
          knowledgeId: props.knowledgeId ?? null,
        }),
      });
      if (!response.ok) throw new Error("failed");
      setStatus("sent");
      setNote("");
    } catch {
      setStatus("error");
    }
  }

  return (
    <details className="mentor-feedback-form">
      <summary>Report this answer</summary>
      <form onSubmit={submit}>
        <label>
          What was wrong?
          <select value={kind} onChange={event => setKind(event.target.value as typeof kind)} disabled={status === "sending" || status === "sent"}>
            <option value="incorrect">Incorrect</option>
            <option value="incomplete">Incomplete</option>
            <option value="unhelpful">Unhelpful</option>
            <option value="privacy_concern">Privacy concern</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label>
          Details
          <textarea
            value={note}
            maxLength={2000}
            rows={2}
            onChange={event => setNote(event.target.value)}
            disabled={status === "sending" || status === "sent" || !props.question}
            placeholder="Optional — helps reviewers verify a correction"
          />
        </label>
        <button type="submit" disabled={status === "sending" || status === "sent" || !props.question}>
          {status === "sending" ? "Sending…" : status === "sent" ? "Sent for review" : "Send feedback"}
        </button>
        {status === "error" && <p role="alert">Feedback could not be sent. Try again later.</p>}
        {status === "sent" && <p role="status">Thanks. Corrections stay pending until verified.</p>}
      </form>
    </details>
  );
}

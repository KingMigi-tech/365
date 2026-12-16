"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { browserTeachingAnswer, type BrowserTeachingAnswer } from "@/lib/mentor/browser-contract";
import type { TutorRequest, TutorResponse } from "@/lib/mentor/contracts";
import type { MentorContext } from "@/lib/mentor/product-context";
import { createShortTermContext } from "@/lib/mentor/memory";
import {
  DEFAULT_MENTOR_FEATURE_FLAGS,
  getBrowserMentorService,
  mentorFeatureFlagsSchema,
  type MentorFeatureFlags,
} from "@/lib/mentor/integration";
import { MentorFeedbackForm } from "./MentorFeedbackForm";
import { MentorHubLinks } from "./MentorHubLinks";
import { MentorMemory } from "./MentorMemory";
import "./mentor.css";

type Message = { id: number; question: string; reply?: TutorResponse; live?: BrowserTeachingAnswer };
const actions = [ ["simplify", "Explain simply"], ["example", "Another example"], ["deeper", "Go deeper"], ["quiz", "Test me"] ] as const;

export function MentorPanel({ context }: { context: MentorContext }) {
  const inputId = useId();
  const [messages, setMessages] = useState<Message[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"offline" | "live" | "unavailable">("offline");
  const [retry, setRetry] = useState<TutorRequest | null>(null);
  const [liveRequested, setLiveRequested] = useState(false);
  const [contextExpanded, setContextExpanded] = useState(false);
  const [flags, setFlags] = useState<MentorFeatureFlags>(DEFAULT_MENTOR_FEATURE_FLAGS);
  const sequence = useRef(0);
  const pending = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const shortTerm = useRef(createShortTermContext());
  const last = messages.findLast(message => message.reply)?.reply;
  const topicId = context.lessonId ?? last?.knowledgeId ?? undefined;
  const limit = messages.length >= 24;
  /** Lesson-scoped live request; server runtime stays fail-closed until separately activated. */
  const canRequestLive = Boolean(context.lessonId || last?.knowledgeId);

  useEffect(() => () => { sequence.current++; controller.current?.abort(); }, []);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [messages, busy, error]);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/mentor/flags", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) return;
        const parsed = mentorFeatureFlagsSchema.parse(await response.json());
        if (cancelled) return;
        setFlags(parsed);
        getBrowserMentorService(parsed);
      } catch {
        // Keep safe defaults when the flags endpoint is unavailable.
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function send(input: Partial<TutorRequest> & { query: string }, online = false) {
    if (pending.current || limit || !flags.mentorEnabled) return;
    pending.current = true;
    const id = ++sequence.current;
    const request: TutorRequest = { cursor: 0, locale: "en", ...input };
    setBusy(true); setError(null); setRetry(request);
    setMessages(items => [...items, { id, question: request.query }]);
    setQuery("");
    const abort = new AbortController(); controller.current = abort;
    const timer = setTimeout(() => abort.abort(), 20000);
    try {
      if (online) {
        const lessonId = context.lessonId ?? request.knowledgeId;
        const payload: { question: string; lessonId?: string } = { question: request.query };
        if (lessonId) payload.lessonId = lessonId;
        const response = await fetch("/api/mentor/inference", { method: "POST", credentials: "same-origin", signal: abort.signal,
          headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!response.ok) throw new Error("Live teaching is unavailable. Continue with the published offline lesson.");
        const live = browserTeachingAnswer.parse(await response.json());
        if (sequence.current !== id) return;
        setMessages(items => items.map(item => item.id === id ? { ...item, live } : item));
        setMode("live");
      } else {
        const service = getBrowserMentorService(flags);
        const result = await service.ask({
          request,
          context,
          shortTerm: shortTerm.current,
          conversationId: context.identity,
        });
        if (sequence.current !== id) return;
        setMessages(items => items.map(item => item.id === id ? { ...item, reply: result.reply } : item));
        setMode("offline");
      }
      setRetry(null);
    } catch {
      if (sequence.current !== id) return;
      setMode("unavailable"); setLiveRequested(false);
      setError(online ? "Live teaching is unavailable. Use offline teaching for this question." : "Teaching could not load. Try again; your question is kept for retry.");
    } finally {
      clearTimeout(timer);
      if (sequence.current === id) { pending.current = false; setBusy(false); }
    }
  }

  function follow(action: TutorRequest["action"], label: string) {
    void send({ query: label, action, knowledgeId: last?.knowledgeId ?? undefined,
      cursor: last && last.action === action ? last.nextCursor : 0 });
  }

  return <section className="mentor-panel" aria-label="Mentor workspace">
    <header className="mentor-heading">
      <div><p className="mentor-eyebrow">THE JOURNEY / {context.area === "lab" ? "MARKET LAB" : context.area.toUpperCase()}</p>
        <h2>Your Mentor</h2><p>A little clarity. Your next question.</p></div>
      <span className={`mentor-status mentor-status--${mode}`} role="status">{mode === "live" ? "Live" : mode === "offline" ? "Offline" : "Unavailable"}</span>
    </header>
    <p className="mentor-disclosure">{mode === "live" ? "Live AI teaching. Academy-sourced answers cite lessons; general answers never invent citations." : mode === "unavailable" ? "Teaching connection unavailable. Offline lessons remain available." : "Published Academy text and authored quizzes. No live AI inference."}</p>
    <div className="mentor-layout">
      <aside className="mentor-context" aria-label="Mentor context">
        <p className="mentor-eyebrow">HERE WITH YOU</p><div className="mentor-context-heading"><h3>{context.title}</h3>
          <button aria-expanded={contextExpanded} onClick={() => setContextExpanded(value => !value)}>{contextExpanded ? "Hide context" : "View context"}</button></div>
        <div className="mentor-context-details" data-expanded={contextExpanded}>
        <ul>{context.facts.map(fact => <li key={fact}>{fact}</li>)}</ul>
        <p className="mentor-footnote">{context.area === "academy" ? "Practice here does not complete lessons or award XP." : "Context stays on this device. Mentor cannot change your simulation or make decisions for you."}</p>
        <p className="mentor-footnote">Chat is short-term. Long-term Mentor memory is opt-in below and stays separate from Academy, Lab and Life saves. Web and video research stay fail-closed until enabled.</p>
        {flags.memory && <MentorMemory />}
        <MentorHubLinks flags={flags} />
        </div>
      </aside>
      <div className="mentor-conversation">
        <div className="mentor-log" ref={log} role="log" aria-label="Mentor messages" aria-live="polite" aria-relevant="additions text" aria-busy={busy} tabIndex={0}>
          {!messages.length && <div className="mentor-welcome"><span aria-hidden="true">✦</span><h3>Make room for understanding.</h3>
            <p>{context.area === "academy" ? "Stay with this lesson. Ask for a smaller step, explore an example, or check what you know." : "Explore a financial concept using the published Academy. Your fictional context is shown alongside, separately from lesson sources."}</p>
            <div className="mentor-starters">
              {(context.area === "academy" ? ["Explain this lesson", "Test me"] : ["What is a stock?", "Explain diversification", "How do candlesticks work?"]).map(text =>
                <button key={text} onClick={() => void send({ query: text })}>{text} <span aria-hidden="true">↗</span></button>)}
            </div></div>}
          {messages.map((message, index) => <div key={message.id} className="mentor-turn">
            <p className="mentor-user"><strong>You</strong>{message.question}</p>
            {message.reply && <article className="mentor-answer"><p className="mentor-eyebrow">MENTOR · OFFLINE</p>
              <p>{message.reply.message}</p>
              {message.reply.excerpts.map(excerpt => <p className="mentor-excerpt" key={excerpt.sourceId}>{excerpt.text}</p>)}
              {message.reply.question && <fieldset className="mentor-quiz" disabled={busy || limit || index !== messages.length - 1 || Boolean(message.reply.feedback)}>
                <legend>{message.reply.question.prompt}</legend>
                {message.reply.question.choices.map(choice => <button key={choice.id} onClick={() => void send({ query: choice.text, action: "answer",
                  knowledgeId: message.reply!.knowledgeId!, quizId: message.reply!.question!.id, choiceId: choice.id })}>{choice.text}</button>)}
                {!message.reply.feedback && <button onClick={() => void send({ query: "Give me a hint", action: "hint", knowledgeId: message.reply!.knowledgeId!, quizId: message.reply!.question!.id })}>Give me a hint</button>}
              </fieldset>}
              {message.reply.feedback && <p className="mentor-feedback"><strong>{message.reply.feedback.correct ? "That’s right. " : "Let’s revisit it. "}</strong>{message.reply.feedback.explanation}</p>}
              <div className="mentor-sources">{message.reply.citations.map(cite => <Link key={cite.sourceId} href={cite.href}>Lesson source · {cite.sourceId} · v{cite.version}</Link>)}</div>
              {message.reply.limitations.length > 0 && <details className="mentor-notes"><summary>Source &amp; coverage notes</summary><ul>{message.reply.limitations.map(text => <li key={text}>{text}</li>)}</ul></details>}
              {index === messages.length - 1 && <MentorFeedbackForm
                enabled={flags.feedback}
                surface={context.area}
                question={message.question}
                responseSummary={message.reply.message}
                knowledgeId={message.reply.knowledgeId}
              />}
            </article>}
            {message.live && <article className="mentor-answer">
              <p className="mentor-eyebrow">MENTOR · LIVE · {message.live.evidence === "academy_sourced" ? "ACADEMY" : "GENERAL"}</p>
              <p>{message.live.explanation}</p>
              <p>{message.live.followUpQuestion}</p>
              {message.live.evidence === "general_model" && <p className="mentor-footnote">General model explanation — not backed by a reviewed Academy citation.</p>}
              <div className="mentor-sources">{message.live.citations.map(cite => <Link key={cite.sourceId} href={cite.href}>Lesson source · {cite.sourceId} · v{cite.version}</Link>)}</div>
            </article>}
          </div>)}
          {busy && <p role="status" className="mentor-loading">Preparing your explanation…</p>}
          {error && <div className="mentor-error" role="alert"><p>{error}</p><button disabled={busy || limit} onClick={() => retry && void send(retry)}>Use offline teaching</button></div>}
        </div>
        <div className="mentor-compose">
          <div className="mentor-actions">{actions.map(([action, label]) => <button key={action} disabled={busy || limit || (!last?.knowledgeId && !context.lessonId)} onClick={() => follow(action, label)}>{label}</button>)}</div>
          <form onSubmit={event => { event.preventDefault(); if (query.trim()) void send({ query, knowledgeId: topicId }, liveRequested && canRequestLive); }}>
            <label htmlFor={inputId}>Your question</label>
            <div className="mentor-input-row"><textarea id={inputId} value={query} onChange={event => setQuery(event.target.value)}
              onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} maxLength={800} rows={2} placeholder="What would you like to understand?" disabled={busy || limit || !flags.mentorEnabled} />
              <button type="submit" className="mentor-send" disabled={busy || limit || !query.trim() || !flags.mentorEnabled}>Send <span aria-hidden="true">↑</span></button></div>
            <div className="mentor-options"><label><input type="checkbox" checked={liveRequested} disabled={busy || !canRequestLive} onChange={event => setLiveRequested(event.target.checked)} /> Request live teaching</label><span>{query.length}/800</span></div>
          </form>
          <div className="mentor-session-footer"><p className="mentor-footnote">{liveRequested && canRequestLive ? "Only this question and optional lesson ID go to the server. Live access requires an enabled, authorized account." : "Educational practice · Guest memory lasts for this page session. Persistent account memory is unavailable."}{!context.lessonId && topicId ? ` Topic: ${topicId}. Name another concept to change topics.` : ""}</p>
          <button className="mentor-clear" disabled={busy || !messages.length} onClick={() => { setMessages([]); setError(null); setRetry(null); setMode("offline"); setLiveRequested(false); shortTerm.current.clear(); }}>Clear conversation{limit ? " to continue" : ""}</button>
          </div>
        </div>
      </div>
    </div>
  </section>;
}

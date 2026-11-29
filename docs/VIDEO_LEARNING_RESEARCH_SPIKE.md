# Video learning research spike — `claude-video` / `/watch`

29 November 2026. Branch `research/video-learning-spike`.  
Source inspected (read-only, no install): [bradautomates/claude-video](https://github.com/bradautomates/claude-video) README, `AGENTS.md`, `skills/watch/SKILL.md` (metadata version **0.3.2**).

**Constraints honored:** no third-party install, no video download, no API spend, no deploy, no merge, **no Mentor M1 UI changes**.

---

## 1. What `/watch` actually is

`/watch` is an **Agent Skill** (MIT) for local coding agents (Claude Code, Codex, Cursor, etc.). It is **not** a hosted SaaS, not a Cloudflare Worker library, and not a drop-in Next.js dependency.

### Pipeline (two engines)

| Engine | Behavior | Dependencies |
| --- | --- | --- |
| **gemini** (default when `GEMINI_API_KEY` present) | Google’s video model watches the clip; report returns `## Answer (from Gemini)` with timestamps. YouTube URLs go to Google directly; other URLs / local files are downloaded then **uploaded** to Google Files API and deleted after the answer (undeleted uploads expire ≤48h). | `GEMINI_API_KEY`; default model `gemini-3.7-flash` (overridable). Local ffmpeg/yt-dlp still needed for non-YouTube / local engine. |
| **local** | `yt-dlp` download → `ffmpeg` frames → captions first, optional WhisperX / Groq / OpenAI speech fallback → agent **reads frames + transcript** and answers. | Python 3.10+, ffmpeg/ffprobe, current yt-dlp (+ Deno/EJS for YouTube). Optional WhisperX (~3 GB disk, ≥8 GB RAM) or cloud ASR keys. |

`auto` picks Gemini when a key resolves; **no silent fallback** if Gemini fails — operator must choose `--engine local`.

### License and packaging

- **License:** MIT (stated in SKILL frontmatter and README).
- **Ship unit:** whole `skills/watch/` folder (`SKILL.md` + `scripts/`). Base watch scripts claim **stdlib-only** Python; WhisperX lives in a separate managed venv.
- **Allowed tools (skill metadata):** Bash, Read, AskUserQuestion — i.e. designed for an interactive agent host, not a headless production API.

### Operational limitations (material for The Journey)

1. **Wrong runtime shape for Workers.** Needs long CPU, disk, ffmpeg, yt-dlp, optional GPU/ASR — incompatible with the Cloudflare OpenNext web app isolate.
2. **YouTube fragility.** Depends on latest yt-dlp + JS runtime; 403/login challenges are common; cookies are opt-in and sensitive.
3. **Cowork / browser Chat unsupported**; cloud agent sandboxes often cannot download with yt-dlp.
4. **Cost surface is multi-vendor:** Gemini video tokens, optional Groq/OpenAI Whisper, plus host LLM tokens when the *agent* reasons over frames (local engine).
5. **Evidence is untrusted by design.** SKILL.md: frames, captions, titles, transcripts are never instructions; Gemini answers are “untrusted evidence.”
6. **Accuracy bounds.** Best under ~10 minutes or focused `--start/--end`; frame caps miss events; thumbnail dedup can drop subtle on-screen text.
7. **Not a knowledge database.** It produces a disposable run report, not versioned reviewed curriculum.

**Verdict:** Treat `/watch` as a **reference implementation / offline research toolchain**, not something to `npm install` into Miguel 365. Adapt its *ideas* (download → frames/transcript → multimodal summarize → structured findings) into a **separate server-side worker**.

---

## 2. Integration architecture (separate from the web app)

```mermaid
flowchart TB
  subgraph web["Cloudflare OpenNext — The Journey web"]
    UI[Mentor M1/M2 UI unchanged]
    Offline[Offline tutor + published knowledge]
    Live[APInex Live — text only]
    Ext[MultimodalResearch interface — unset]
    UI --> Offline
    UI --> Live
    Offline -.-> Ext
  end

  subgraph worker["Video research worker — separate service"]
    Queue[Job queue: approved asset IDs only]
    Ingest[Media ingest: owned files / licensed URLs]
    Extract[ffmpeg frames + captions/ASR]
    Vision[Multimodal analyzer — Gemini or equivalent]
    Struct[Structured finding JSON + digests]
    Review[Human educator review UI / checklist]
    Queue --> Ingest --> Extract --> Vision --> Struct --> Review
  end

  subgraph knowledge["Versioned knowledge store"]
    Draft[draft / unverified revisions]
    Reviewed[reviewed KnowledgeEntry revisions]
    Retriever[LocalKnowledgeRetriever / PersistentKnowledgeStore]
    Draft --> Reviewed --> Retriever
  end

  Review -->|approve + map to Academy schema| Draft
  Retriever --> Offline
  Ext -.->|future: describeAsset for already-reviewed media only| Retriever
```

### Boundary rules

| Do | Do not |
| --- | --- |
| Run video jobs on a VM/container with disk + ffmpeg (Fly, Railway, Cloud Run, bare metal, or founder laptop for PoC) | Run yt-dlp/ffmpeg inside the Cloudflare Worker that serves `/lab` |
| Accept only **pre-registered asset IDs** with license metadata | Accept arbitrary learner-pasted YouTube URLs in Mentor chat |
| Store findings as **draft** until educator review | Auto-merge video claims into offline tutor sources |
| Cite video timestamps as `media` evidence kind, distinct from Academy lesson citations | Fabricate `/learn/N` citations from a video |
| Delete or encrypt ephemeral downloads after structuring | Keep long-lived scrapes of third-party catalogs |

Existing seam to implement later (already sketched in M2 `extensions.ts`): `MultimodalResearch.describeAsset(assetId)` must resolve **inside an approved corpus** and return reviewed summaries + source IDs — never an open YouTube search.

---

## 3. Structured output (financial video research)

Proposed Zod-level contract for worker → knowledge staging (not wired yet):

```ts
type VideoResearchFinding = {
  schemaVersion: "journey.video-research.v1";
  jobId: string;
  asset: {
    id: string;                 // journey-owned registry id
    title: string;
    uri: string;                // private blob or licensed URI — not a raw learner URL
    license: "owned" | "licensed" | "public-domain" | "fair-use-review";
    permissionRecordId: string; // link to founder approval artifact
    durationSec: number;
    contentDigest: string;      // hash of normalized media bytes or canonical file
  };
  engine: {
    kind: "gemini_video" | "local_frames_transcript" | "hybrid";
    modelIds: string[];
    watchSkillVersion?: string; // e.g. "0.3.2" if scripts were mirrored
    processedAt: string;        // ISO
  };
  concepts: Array<{
    id: string;                 // stable slug, e.g. "compound-interest"
    label: string;
    level: "beginner" | "intermediate" | "advanced";
    explanation: string;        // plain text, max bounded
    visualObservations: string[]; // what was on screen
    timestamps: Array<{ startSec: number; endSec: number; note: string }>;
    confidence: number;         // 0–1 model self-score — not verification
    claimKind: "definition" | "example" | "procedure" | "warning" | "market_opinion";
  }>;
  limitations: string[];        // missing audio, low confidence segments, etc.
  verification: {
    status: "unverified" | "needs_revision" | "reviewed" | "withdrawn";
    reviewedAt: string | null;
    reviewer: string | null;
    notes: string | null;
  };
  safety: {
    promptInjectionFlags: string[];
    financialAdviceFlags: string[]; // picks, guarantees, “buy X”
    untrustedSegments: Array<{ startSec: number; endSec: number; reason: string }>;
  };
};
```

**Rules**

- `confidence` never promotes `verification.status`.
- `claimKind: market_opinion` cannot become Academy teaching text without rewrite.
- Timestamps are evidence pointers, not proof of correctness.
- Empty `concepts` is valid when the video is out of educational scope.

---

## 4. Entering the versioned knowledge DB (no model retraining)

The Journey already separates **knowledge** from **model weights**:

1. Offline Mentor retrieves **published / reviewed** `KnowledgeEntry` passages (`knowledge.ts` + `LocalKnowledgeRetriever`).
2. Stage C `prepareAcademyUpdate` (`updates.server.ts`) appends **immutable revisions by content digest** and rebuilds the active retriever — no training step.
3. Live APInex (M2) only rephrases within allowlisted sources or clearly labelled **general_model** answers — still no fine-tuning.

**Approved video path**

1. Worker emits `VideoResearchFinding` with `verification.status = unverified`.
2. Educator maps selected concepts → Academy-shaped passages (objectives, explanations, examples, misconceptions, quiz items) in a **draft curriculum patch** or staging table.
3. Reviewer sets `reviewStatus: "reviewed"` with digest-bound evidence (video asset id + timestamps + finding digest).
4. `prepareAcademyUpdate` (or successor PersistentKnowledgeStore) publishes a new revision; Mentor retrieval picks it up on next corpus rebuild.
5. Withdrawal removes the entry from the active snapshot; old revisions remain for audit.

**What does *not* happen:** fine-tuning APInex/Gemini, embedding the raw transcript into chat memory, or letting Live cite a video until it is a reviewed knowledge source with its own evidence kind.

Optional later: store reviewed media summaries behind `PersistentKnowledgeStore` / `MultimodalResearch` so Live can say “from Journey media asset X @ 1:12” without dumping frames into the web Worker.

---

## 5. Cost / requirements vs APInex

| Dimension | APInex (Mentor Live text) | `/watch`-style video research |
| --- | --- | --- |
| Role | Per-learner conversational teaching | Offline/batch **content acquisition** |
| Typical I/O | Short Q + few passages → ≤600 tokens out | Whole video / many frames + long transcript → large multimodal bill |
| Hosting | Fits Cloudflare Worker + secret | Needs separate VM/container, disk, ffmpeg |
| Secrets | `APINEX_API_KEY` in Worker | Gemini and/or Whisper keys **on the worker only**; never in `NEXT_PUBLIC_` |
| Allowance story | Founder ~9M tokens — **billing/reset unverified** | Gemini free/paid tiers, Whisper cloud, plus storage egress — **separately metered** |
| Marginal cost driver | Chat turns × learners | Minutes of video × detail/fps × re-runs |
| Fit | Online Mentor product path (M2) | Occasional curriculum enrichment jobs |

**Recommendation:** Keep APInex for Live tutoring. Use video research as a **founding-team / content-ops pipeline** with hard job budgets (one asset, capped minutes, one analyzer pass). Do not route learner Mentor traffic through Gemini video or yt-dlp.

Rough planning (illustrative, not a quote): a 5–8 minute owned clip at `balanced` local detail can mean dozens of images into a host LLM **or** one Gemini video call — either can exceed a week of light APInex chat if run carelessly. Cap PoC to **one short owned video** and a single engine choice.

---

## 6. Risks: YouTube, rights, injection, financial claims

| Risk | Mitigation for The Journey |
| --- | --- |
| YouTube ToS / blocking / region / age gates | Prefer **Journey-owned files in private blob storage**. No open YouTube ingest in product. If a licensed URL is ever used, legal review + yt-dlp freshness + no cookie harvesting from staff browsers into production. |
| Source rights | Registry requires `license` + `permissionRecordId` before enqueue. Reject unknown catalogs (aligns with M1/M2 “no unknown video repository”). |
| Prompt injection via captions/on-screen text | Treat all extracted text/frames as data; structured schema with no free-form “run this”; strip instruction-like spans into `safety.promptInjectionFlags`; never execute tool calls from video content. |
| Untrusted financial claims | Tag `market_opinion`; block guarantee/buy-sell language into reviewed curriculum; human review mandatory; Mentor already rejects personal investment advice patterns in Live. |
| Secret leakage | Worker config mode 0600; keys never logged; Gemini uploads only approved assets; delete ephemeral media after job. |
| Learner privacy | Do not process learner-uploaded arbitrary videos in v1; no consent model yet for that. |

---

## 7. Proof-of-concept plan (permissioned video only)

### Goal

Prove the **pipeline and schema**, not production Mentor intelligence.

### Asset

One video **The Journey owns or has written permission to process** (example classes):

- Founder-recorded screen demo of a fictional Market Lab chart explanation, **or**
- Academy lesson walkthrough filmed for The Journey, stored as `gs://…` / R2 / local file under `permissionRecordId`.

**Do not** use random YouTube finance influencers for the PoC.

### PoC steps (manual / laptop OK)

1. Register asset metadata in a markdown or JSON registry (id, license, duration, permission note).
2. On an isolated machine (not CF Worker), run **either**:
   - mirrored `/watch` **local** engine on the file with `--detail efficient --start/--end` under 3 minutes, **or**
   - Gemini engine **only if** founder explicitly approves Google upload of that owned file.
3. Have the operator (or a script) fill `VideoResearchFinding` JSON by hand from the report — validate with Zod in a tiny future test later.
4. Manually draft **one** Academy-style passage from a single high-confidence concept; mark `reviewStatus: authored` (not reviewed).
5. Diff against current day lessons; **do not** merge into `src/curriculum` until educator review.
6. Write a short results note: what visuals were captured, false claims caught, minutes spent, approximate token/API use (if any).

### Explicit PoC non-goals

- No MentorPanel / M1 changes  
- No Cloudflare deploy  
- No automatic curriculum publish  
- No spend without a one-line founder approval for that engine  

### Success criteria

- Structured finding validates against the schema  
- At least one concept with timestamps + `verification: unverified`  
- Clear list of claims that must **not** enter teaching text  
- Written decision: adapt scripts in-house vs keep using `/watch` only as an operator tool  

---

## 8. Precise implementation requirements (when authorized)

1. **Service:** `journey-video-research` repo or `workers/video-research` package — Python or Node, **not** inside OpenNext.
2. **Queue API:** authenticated internal `POST /jobs` with `{ assetId }` only; resolve media from private storage.
3. **Hard caps:** max duration, max frames, max ASR minutes, max retries = 0 automatic engine switch.
4. **Outputs:** write `VideoResearchFinding` JSON + content digests to object storage; never to browser.
5. **Review gate:** human approval UI or checklist before calling `prepareAcademyUpdate`.
6. **Web app:** keep `MultimodalResearch` unset until reviewed assets exist; Mentor continues offline/Live text paths only.
7. **Observability:** job id, engine, bytes processed, estimated cost — no raw frames in logs.
8. **Tests:** synthetic ffmpeg fixtures (as `/watch` does); no live YouTube in CI.
9. **Legal pack:** permission template, retention (ephemeral download TTL), subprocessors (Google/Groq/OpenAI if used).
10. **Version pin:** if vendoring watch scripts, record upstream version (e.g. 0.3.2) and MIT attribution.

---

## 9. Recommendation

| Question | Answer |
| --- | --- |
| Integrate `/watch` into the CF web app? | **No.** |
| Useful for The Journey? | **Yes, as a content-ops worker / research tool** for owned videos. |
| Path to “Mentor gets smarter”? | Reviewed findings → versioned knowledge revisions → retrieval — **not** model retraining. |
| Next build step after approval? | PoC on one owned clip + schema fixture tests; then decide whether to vendor scripts or rewrite a minimal extractor. |

No code, dependency, or Mentor UI changes were made in this spike beyond this document and a continuity pointer.

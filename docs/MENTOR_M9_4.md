# Mentor M9.4 — YouTube and multimodal research

Branch `feat/mentor-m9-4-video-research`. Follows `docs/AI_MENTOR_ROADMAP.md` and the earlier spike in `docs/VIDEO_LEARNING_RESEARCH_SPIKE.md`. **Does not install or integrate** `bradautomates/claude-video`. Not merged or deployed.

## Investigation — bradautomates/claude-video

| Field | Finding (reviewed 8 December 2026) |
| --- | --- |
| Exact URL | https://github.com/bradautomates/claude-video |
| Package shape | Agent Skill `/watch` (`skills/watch/`), not an npm library for Next.js |
| Version inspected | Skill metadata **0.3.2** (`SKILL.md`); latest push **2026-09-25** (`chore: release 0.3.2`) |
| License | **MIT** (GitHub `license.spdx_id=MIT`; skill frontmatter `license: MIT`) |
| Maintenance | Public, not archived; ~23k stars / ~2.5k forks; **235 open issues**; last code push ~2.5 months before this review (repo `updated_at` can move without new commits) |
| Language | Python |
| Primary deps | **yt-dlp**, **ffmpeg/ffprobe**; optional **WhisperX** (~1.5–3 GB), Groq/OpenAI Whisper, **Gemini** video API |
| Runtime tools | Skill allows Bash / Read / AskUserQuestion — interactive agent host, not Cloudflare Workers |
| Security notes | Treats frames/captions/transcripts as untrusted evidence; Gemini uploads YouTube/local media to Google Files API; cookie jars opt-in; keys in `~/.config/watch/.env`; no silent Gemini→local fallback |
| Deployment fit for Journey web app | **Incompatible** with OpenNext/Cloudflare isolates (disk, long CPU, yt-dlp, optional GPU/ASR). Suitable only as a **separate content-ops worker** or operator laptop tool |
| Transcript capability | Yes — native captions first; WhisperX / Groq / OpenAI fallback |
| Audio capability | Via transcription backends; not a general audio-understanding API in-app |
| Visual capability | **Local engine:** sampled frames for the *host agent* to read. **Gemini engine:** Google video model “watches” and returns timestamped answers. Skill explicitly: *transcript-only evidence cannot establish visual facts* |
| Install decision | **Do not install** into Miguel 365 until founder approval. Reuse ideas only |

**Verdict:** Keep `/watch` as a reference implementation. Journey ships a **provider-independent** video research module with fixtures; wire a real worker later under authorization.

## Journey design (implemented)

```mermaid
flowchart TD
  R[Authorized asset registry] --> O[Video orchestrator]
  O -->|cache hit by contentDigest| C[Cached finding]
  O -->|miss| P[VideoResearchProvider]
  P --> A[Analyze: concepts / charts / claims]
  A --> W[Optional M9.3 web verify]
  W --> F[VideoResearchFinding pending]
  F -->|human approve| K[Pending corpus education doc]
  K -->|corpus.approve| G[Searchable knowledge]
```

### Capabilities

- Video metadata from the authorized registry
- Timestamped transcript segments (when provider supplies them)
- Educational concepts, transcript-described chart talk, visual chart/demo observations when modality allows
- Frame observations with explicit `sourceModality`
- Claims flagged for external verification; optional cross-check via M9.3 web research
- Digest cache + budget cache-avoidance accounting
- Approval required before corpus ingest

### Honesty rules

| Modality | May claim |
| --- | --- |
| `metadata_only` | Registry fields only |
| `transcript_only` | Captions/transcript analysis — **must say it did not watch the video** |
| `visual_frames` | Sampled frame observations (+ transcript if present) |
| `multimodal_video_model` | Model watched authorized media; still untrusted evidence |

### Non-goals / limitations

- No `npm`/`pip` install of claude-video in this module
- No arbitrary learner YouTube URLs
- No yt-dlp/ffmpeg inside the web Worker
- No auto-promotion of video text into Academy curriculum
- Platform copyright and API quotas remain operator responsibilities for any future provider
- Fixture provider only in CI; production provider unset by default (`MENTOR_VIDEO_RESEARCH_ENABLED`)

## Enablement

```
MENTOR_RESEARCH_ENABLED=true
MENTOR_VIDEO_RESEARCH_ENABLED=true
```

Inject a server-only `VideoResearchProvider` after review. Budget spend uses the M9.5 `research` feature.

## Files

- `src/lib/mentor/video/*`
- `MentorExtensions.multimodal` seam in `extensions.ts`
- Docs: this file + prior spike

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| Unit tests (`src/lib/mentor/video`) | 7 passed |
| Full mentor suite | 123 passed, 85 skipped (open acceptance/review gates) |
| `npm run build` | Pass |
| claude-video installed? | **No** |

Founder approval is required before installing `/watch`, enabling `MENTOR_VIDEO_RESEARCH_ENABLED`, merge or deploy.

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

## Independent audit — 8 December 2026

**Decision: not ready for approval as a video research capability.** The shipped code is a disabled, provider-independent scaffold. It has no production media extractor, no YouTube downloader, no frame sampler, no multimodal model integration, and no video route. Its built-in provider returns synthetic fixtures. The analyzer classifies transcript text with regular expressions; it cannot establish what appears in the pixels. A future provider may supply frame observations, but the orchestrator currently trusts the provider's declared modality without checking the asset's visual permission. The `/watch` reference implementation can analyze sampled frames through its host agent or use Gemini video, but it is not installed here.

The repository's MIT license applies to `/watch` code, not to the videos it downloads or processes. Its ffmpeg/ffprobe, yt-dlp, optional WhisperX and cloud model dependencies add native-binary, maintenance, resource, data-transfer and cost exposure. No third-party code was installed for this audit. The current registry stores self-declared `license` and `permissionRecordId` strings in memory; it does not check the underlying rights record. Open YouTube URLs are refused as inputs, but registration is not an authorization service. The earlier table's “235 open issues” conflates the repository's issue and pull-request counts; the GitHub page showed 70 issues and 165 pull requests at audit time.

### Reproducible evidence

The new regression suite is `src/lib/mentor/video/independent-review.test.ts`. Its ten synthetic, permission-labeled fixtures cover candlestick explanation, diversification, risk, support/resistance, a time-sensitive rate, misleading investment advice, transcript prompt injection, unavailable transcript, an unsupported chart claim, and an ETF definition. These fixtures do **not** establish actual video accuracy or licensing of external media. All ten passed for transcript cue detection, timestamp copying, source modality labeling and pending review. A passing timestamp-copy check means only that the analyzer copied the supplied timestamp, not that it checked the media timeline.

The seven pre-existing video tests passed. Across the 19 new tests, 13 passed and six intentionally fail to preserve evidence of confirmed defects; combined result: **20 passed, six failed**. `npm run typecheck`, `npm run build`, and `npm run cf-build` passed. The first `cf-build` attempt was blocked by workspace sandbox writes to Wrangler's profile directory; an approved rerun completed and produced `.open-next/worker.js`. Packaging success does not test runtime media processing, which is absent.

| Severity | Confirmed finding | Evidence and required correction |
| --- | --- | --- |
| **High** | Unverified advice leaks into a knowledge proposal through the full transcript copied as a concept explanation. The claims filter does not protect this path. The resulting document still needs corpus approval, so there is no observed automatic searchable promotion. | `analyze.ts:40-55`; `proposals.ts:9-15`. The `concept-with-advice` test finds “Buy ABC now for guaranteed profit” in a proposal despite its claim remaining unverified. Build summaries only from reviewed, segment-bound claims; reject or quarantine advice and injection text before any approval. |
| **High** | The provider can declare visual evidence for an asset whose allowed modalities exclude visual inspection. This can produce a false “watched frames” disclosure. | `orchestrator.ts:118-125`; `analyze.ts:35-36,61-80`. `modality-spoof` fails. Enforce intersection of requested, provider-supported and asset-authorized modalities before extraction and on the returned evidence. |
| **Medium** | Digest-only cache returns a finding for another registered asset, preserving the first asset's ID, title, permission and source attribution. | `orchestrator.ts:52-62`; `cache.ts:6-17`. `alice`/`bob` duplicate-digest test fails. Bind cache entries to asset ID, permission revision, provider, modality and analysis version, or safely rebind and revalidate all source fields. |
| **Medium** | Provider timestamps beyond the video's duration are accepted and copied to claims. Negative timestamps are rejected by schema, but chronology and upper bounds are not checked. | `schema.ts:39-50,61-75`; `analyze.ts:96-110`. The 120-second timestamp on a 60-second fixture is accepted. Validate every interval and frame against asset duration and report transcript alignment uncertainty. |
| **Medium** | Cached results bypass the `enabled` check, so disabling video research still returns a prior transcript finding. | `orchestrator.ts:52-64`. `cached-after-disable` test fails. Apply the enablement and access checks before reading the cache. |
| **Medium** | A detected instruction in a frame observation remains verbatim in `frameObservations`, despite sanitizing its chart summary. Consumers of the raw finding can encounter prompt injection. | `analyze.ts:61-81,153`; `safety.ts:10-24`. `visual-injection` test fails. Return only sanitized observations and treat all media text as untrusted at every downstream prompt boundary. |
| **Medium** | Budget accounting records a fixed estimate (2,000 research tokens by default) instead of provider usage; provider extraction has no usage field. A failed extraction is also charged the estimate. This is a planning reservation, not actual cost measurement. | `orchestrator.ts:100-107,165-179`; `provider.ts:3-14`; `schema.ts:149`. Add provider usage metadata, actual charge reconciliation, and separate cost limits for frame sampling, ASR and multimodal APIs. |
| **Medium** | Rights and approval evidence are not durable or authenticated: registry is in memory; any caller of `approveVideoFinding` can pass an arbitrary reviewer name. This is not exposed through a video route today, but must be resolved before service integration. | `registry.ts:4-29`; `proposals.ts:38-61`. Use durable asset permissions, digest-bound approvals and server-side reviewer authorization. |

**Approval gate:** supply a licensed, isolated media worker and ten truly permissioned audio/visual fixtures with independent ground-truth timestamps; fix the six regression failures; demonstrate rights verification, reviewer authentication, measured provider cost, and safe corpus promotion. Re-run the Cloudflare build and relevant security tests before enabling the feature. No merge, deployment or module advancement was performed by this audit.

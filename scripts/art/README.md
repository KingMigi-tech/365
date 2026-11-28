# Offline A01 art tooling

Read [the workflow](../../docs/EPISODE_ART_WORKFLOW.md). These tools make no network calls and do not read API keys.

- `node scripts/art/prepare-job.mjs blink` prints a reference-backed job. Other jobs: `apartment`, `pawn`.
- `node scripts/art/validate-assets.mjs` checks versioned files, hashes, image dimensions/alpha and the gameplay art allowlist.
- `episode01-prompts.json` records the prompts and reference paths used for the review assets.
- `episode01-revisions.json` records the later `phoneV2`, `foodV2` and `pawnV3` reference edits; these can also be passed to `prepare-job.mjs`.
- `episode01-manifest.json` records provenance and explicit approval gaps.

Generation in this session used the available built-in image tool, not a browser API. For a later explicitly selected CLI/API workflow, follow the installed imagegen skill and configure `OPENAI_API_KEY` locally. No generation happens when a player loads a scene.

Promotion is a reviewed code change after asset-specific founder approval. A generated file, successful test or manifest status is not founder approval. Runtime derivatives require `status: runtime-derivative` linked to a `founder-approved-gameplay` master hash; see [approval record](../../docs/EPISODE_01_ART_APPROVAL.md).

Animation inventory: `episode01-animation-manifest.json` + `node scripts/art/validate-animation-assets.mjs`. See [character animation spec](../../docs/EPISODE_CHARACTER_ANIMATION_SPEC.md).

# Offline art production workflow

25 November 2026. The image-generation tool was actually available in this Codex session and was used for six reference edits, including revisions. This does not establish that another Codex or Cursor installation has it. No API key was requested or exposed, and no browser generation endpoint was added.

## Recommended service

Use OpenAI Images **edits** for reference-sensitive stills, with the canonical portrait and opening apartment as inputs. The [official guide](https://developers.openai.com/api/docs/guides/image-generation) documents reference editing and possible organization verification; the [edit API reference](https://developers.openai.com/api/reference/resources/images/methods/edit) lists supported models. Use a pinned model available to the account and record it per job. Do not treat model names or account access as guaranteed forever.

For a reproducible external API workflow, configure a billed API project, access to the selected model, any required organization verification, and a local `OPENAI_API_KEY` in an ignored environment file or secret manager. Allow outbound HTTPS to `api.openai.com` and local writes to staging. Confirm rights to send the supplied references. Never prefix this secret with `NEXT_PUBLIC_`, send it to a client component, log request authorization, or paste it into chat. There is no need for runtime player permission because generation is an authoring operation, not a gameplay feature.

The current built-in generation route required no project API credential. Exact backend model/version was not exposed by that tool, so the manifest records it as unknown. If a future operator explicitly selects the CLI/API fallback, use the installed imagegen skill's supported CLI, with `edit` and reference files; do not silently replace models. Account usage/billing and current [API pricing](https://openai.com/api/pricing/) should be checked before a batch. No cost estimate or remote batch purchase is implied here.

## Production steps

1. Choose the A01 beat, emotional change and exact input references. Run `node scripts/art/prepare-job.mjs blink` (or `apartment` / `pawn`) to print a local job with current reference hashes. It makes no network request.
2. Generate offline with the declared references. For an existing identity, text-only generation is not an allowed production route. Edit one invariant at a time: eyelids, pose, a prop, or lighting. Do not replace the room or wardrobe.
3. Save a new version in `public/journey-art/staging/episode01/`. Never overwrite a locked master. Record prompt, references, generator, returned model if available, dimensions, alpha and hash. Exact prompts are in `scripts/art/episode01-prompts.json` and `episode01-revisions.json`.
4. Review side by side against the portrait and opening; inspect all motion frames. Reject extra fingers, identity drift, moving furniture, changing sleeves, text baked into art and contradictory props. The existing pawn plate demonstrates why file existence is not acceptance.
5. Present concrete assets and motion at `/world/episode/review`. Founder approval must specify the file/version and scope. Store the evidence and hash. Historical demo approval is not transferable to a new edit.
6. After explicit approval, create optimized runtime derivatives, record their relationship to the approved master, add them to the runtime allowlist and catalogue, and verify all branches and mobile crops. Keep the engine responsible for scene selection. No automatic promotion script accepts a status flag as proof of founder consent.
7. Run `node scripts/art/validate-assets.mjs`. It checks hashes, dimensions, alpha and that episode/catalogue runtime references belong to the historical approval set. Missing or altered assets fail validation. Approval gaps remain explicit even when technical validation passes.

## This session's outcomes

Created a four-frame transparent blink/reaction sheet, clean apartment background, and three consequence candidates using image inputs. Phone-v2 and food-v2 preserve the opening's long sleeves, fridge/window arrangement and table. Pawn-v2 inadvertently removed the phone; pawn-v3 restores it using both the edited shot and original room as references. The rejected intermediate is retained for provenance. All new assets are project-local and review-only. The blink contains distinct eyelid drawings; the sheet needs registration/edge cleanup. Founder approval recorded 26 November 2026 for phone-v2, food-v2 and pawn-v3 only; see [approval record](EPISODE_01_ART_APPROVAL.md). Blink, clean apartment, pawn-v2 and movement frames remain unapproved. No new character identity, personal name or landlord portrait was created.

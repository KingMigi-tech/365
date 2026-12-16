# Mentor gate-check automation (draft)

Use this when creating a Cursor Automation from the Agents Window. Do **not** auto-merge or auto-deploy.

## Intent

| Field | Value |
| --- | --- |
| Name | Mentor M9 gate check |
| Description | On mentor PRs, re-run Mentor acceptance suites and comment pass/fail against M9.1–M9.7 gates. Never merge or deploy. |
| Trigger | Pull request opened or pushed on repo `KingMigi-tech/365` (mentor-related branches preferred) |
| Tools | Comment on PRs; optional manage check runs |
| Outcome | PR comment with gate table; clear NO-GO language if any high gate fails |

## Agent instructions (paste into Automations editor)

```
You are verifying AI Mentor quality gates for The Journey repo.

1. Checkout the PR head. Do not merge, push to main, or deploy.
2. Run: npm test -- src/lib/mentor
3. Separately note results for:
   - src/lib/mentor/memory/m9-1-review.test.ts
   - src/lib/mentor/rag/independent-review.test.ts
   - src/lib/mentor/budget/independent-review.test.ts
   - src/lib/mentor/integration/final-review.test.ts
   - src/lib/mentor/research/independent-review.test.ts (provider still pending — fail-closed OK)
   - src/lib/mentor/video/independent-review.test.ts (provider still pending — fail-closed OK)
4. Run npm run typecheck and npm run lint when practical.
5. Comment on the PR with a table: Module | Gate | Result | Notes.
6. Status language must match docs/AI_MENTOR_ROADMAP.md. Never claim release approval.
7. If RAG recall@5 < 0.85, memory acceptance fails, citations drop, or feature flags teach while disabled: say NO-GO for merge.
8. Never enable live/web/video providers, never write secrets, never deploy.
```

## To finish in Agents Window

1. Open Cursor Automations editor with this draft.
2. Confirm GitHub repo `KingMigi-tech/365` and PR trigger scope.
3. Enable PR comment action.
4. Save. Do not add deploy tools.

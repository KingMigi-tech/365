# Cursor handoff — Mentor M1

Open **`E:\365\.worktrees\mentor-m1`** as the repository. Branch: **`feat/mentor-m1-product`**, based on `main` commit `b03d8db`. The changes are uncommitted; inspect and commit this worktree before pushing. During this task, the original `E:\365` checkout independently moved from the animation branch to `main` at `93b71dd` (animation PR #8 merged) and has other pending work, including `teaching.server.ts`. This implementation did not change that checkout. Do not scoop its unfinished `/mentor` and `/api/mentor/ask` files into this PR. After committing M1, reconcile with the updated `main`, preserving both continuity entries and the animation work; rerun checks on the combined result. The recorded M1 tests apply to the `b03d8db` baseline.

The founder asked Cursor to handle the PR and deployment. No PR, push, merge or deployment was performed by this implementation. Target the eventual PR at `main`; do not merge or deploy without applicable founder approval. Real inference is a separate gated activation, not a deployment toggle.

Suggested PR title: **Add contextual offline Mentor across Lab, Academy and Life**

Suggested description:

> The offline mentor foundation previously had no integrated product surface. This adds one shared responsive Mentor workspace in Market Lab, lesson-context assistance in Academy, and read-only fictional context in Life, with authored explanations, quizzes, citations, accessible modal focus and explicit Offline/Unavailable/Live states. Teaching activity cannot write to saves, progress, balances or rewards.
>
> A separate browser inference route is tested through injected mocks and fails closed in the shipped runtime. Production authentication, authorization, atomic durable quotas, reviewed provider composition, credentials and approval remain required; the restricted CLI pilot is unchanged. No real provider calls or learner retention were introduced.
>
> Validation: typecheck, lint, production build, 168 unit tests; 18 final Mentor/Market Lab desktop/mobile browser tests plus 24 existing regression cases passed. Six screenshots and exact online activation steps are in `docs/MENTOR_M1.md` and `docs/mentor-m1/REVIEW.md`.

Review [M1 implementation and activation requirements](../MENTOR_M1.md) and [screenshots](REVIEW.md). Keep the browser feature disabled. No dependencies, lockfile, save schemas, gameplay rules or animation features changed. The MarketLabClient diff only adds a presentation hook for the mobile action dock.

Reproduce from this worktree:

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
# In one terminal:
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3110
# In another:
$env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:3110'
npx.cmd playwright test e2e/mentor-m1.spec.ts e2e/market-lab.spec.ts
```

The local build requires the existing Google Fonts download access. No `.env.local` or real credentials are needed. Never use the unfinished animation-checkout browser ask path to bypass the M1 activation gates.

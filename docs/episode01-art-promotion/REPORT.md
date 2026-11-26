# Episode 01 artwork promotion report

Branch: `journey/ep01-art-promotion` · 26 November 2026

## 1. Approved artwork registered

Founder statement: “phone-v2: approve; food-v2: approve; pawn-v3: approve.”

| Master (unchanged) | SHA-256 | Scope |
|---|---|---|
| `public/journey-art/staging/episode01/phone-v2.png` | `d6abaf7e668b6d6858a6b1fa05d89e9b1907bbde2e331dceb9fcc35b3e1de8c6` | A01 phone still |
| `public/journey-art/staging/episode01/food-v2.png` | `00df2f6e5dfe7b4bad21552106f0091a3fbc5467061eebac38ef082f824a5023` | A01 food still |
| `public/journey-art/staging/episode01/pawn-v3.png` | `4d2d4075cf866a55407a71f42a4c39de044ea1021d1198a543060bda6df89e64` | A01 pawn still |

Record: [EPISODE_01_ART_APPROVAL.md](../EPISODE_01_ART_APPROVAL.md). Not approved: blink sheet, clean apartment, pawn-v2, movement frames.

## 2. Production derivatives

| Runtime path | SHA-256 | Size | Derived from |
|---|---|---|---|
| `public/journey-art/scenes/a01-evening-phone-v2.jpg` | `826da379a66ced26addfbb4880255c46f438aedea71eab21a2f62ff48601fd1e` | 1600×900 | phone-v2 |
| `public/journey-art/scenes/a01-evening-food-v2.jpg` | `df9c5896ec93d027968abb2f5f96148d88d006e78022be681568ad86a3c56733` | 1600×900 | food-v2 |
| `public/journey-art/scenes/a01-evening-pawn-v3.jpg` | `63e5f6c694a384098571888af0b17e3828027ff85dde2f8113b81ae65a670fa8` | 1600×900 | pawn-v3 |

Masters unchanged. Opening plate remains `a01-room-rent-worry.jpg`.

## 3. Screenshots (after promotion)

Captured by Playwright on the consequence beat after each first choice:

| Path | Desktop | Mobile |
|---|---|---|
| Phone | [chromium-phone.png](../episode01-proof/chromium-phone.png) | [mobile-phone.png](../episode01-proof/mobile-phone.png) |
| Food | [chromium-food.png](../episode01-proof/chromium-food.png) | [mobile-food.png](../episode01-proof/mobile-food.png) |
| Pawn | [chromium-pawn.png](../episode01-proof/chromium-pawn.png) | [mobile-pawn.png](../episode01-proof/mobile-pawn.png) |

Before: historical demo plates `a01-evening-phone.jpg` / `a01-evening-food.jpg`, with pawn falling back to the opening plate. After: approved v2/v3 derivatives for all three engine paths.

## 4. Automated results

- `node scripts/art/validate-assets.mjs` — pass (12 assets, 6 runtime paths)
- `npm run typecheck` — pass
- `npm run lint` — pass
- `npm test` — 155 passed
- `npm run build` — pass
- Playwright `e2e/episode.spec.ts` chromium — 6 passed
- Playwright `e2e/episode.spec.ts` mobile — 6 passed
- Playwright `e2e/homepage.spec.ts` chromium — 2 passed

## 5. Outstanding visual notes

- Motion studies on `/world/episode/review` remain experimental (not approved).
- Close-node and A02 still rely on layered/fallback presentation where plates are missing.
- Window rain uses art-key layouts, not filename heuristics; fine-tune per device if a crop still clips the city window oddly.
- Historical phone/food JPEGs kept for provenance; not used by Episode 01 runtime.

## 6. Out of scope

No merge/deploy from this report. No new episodes, Life Engine money rules, or AI Mentor changes.

# Mentor M1 visual review

28 November 2026. Local production build; synthetic test data; offline authored teaching. These screenshots do not depict real inference or founder visual approval.

| Surface | Desktop | Mobile |
| --- | --- | --- |
| Market Lab | [Workspace and quiz feedback](screenshots/chromium-lab.png) | [Workspace and context](screenshots/mobile-lab.png) |
| Academy | [Lesson-aware Mentor](screenshots/chromium-academy.png) | [Lesson-aware Mentor](screenshots/mobile-academy.png) |
| Life | [Read-only fictional projection](screenshots/chromium-life.png) | [Mobile Mentor](screenshots/mobile-life.png) |

The Lab screenshots capture the complete workspace at a tall viewport to avoid fixed-header artifacts in full-page browser capture. Browser interaction checks also run at the normal desktop and Pixel 5 viewport sizes. Academy/Life screenshots use the normal viewport. The transcript is a scrollable region; the fixed composer remains available in the modal. Mobile users can expand **View context** for local facts without sending those facts to a server. For short landscape screens the whole panel scrolls.

Reviewed: Journey palette and typography, readable source links/status labels, wrap/no horizontal overflow, source text rendering, composer access, keyboard focus, modal close/restore, and separation from cinematic choices. The Lab mobile action dock originally obscured Mentor during inspection; it now stays in the simulator flow whenever the workspace is open. No artwork or animation asset was created, substituted or changed.

The in-app source badge is Offline. Mocked Live is tested separately and deliberately excluded from these product screenshots. See [implementation, tests and activation gates](../MENTOR_M1.md).

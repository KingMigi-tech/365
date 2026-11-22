# TESTING

## Automated (Vitest)

```bash
npm test
```

Covers:
- Quiz scoring / pass marks
- Teach-before-practice and day unlock gates
- 365 curriculum registry + Days 1–7 availability
- Learning vs product journal separation

## Manual verification (Phase 1)

1. `npm run dev` → open http://localhost:3000
2. Start Day 1 → mark teach steps → confirm practice gated until done
3. Complete practice + quiz → see Day 2 unlock on Journey map
4. Write learning journal + discovery entry → refresh → entries remain
5. Export backup → clear site data → import backup → progress restored
6. Open Day 8 → see honest draft/coming-soon state (not fake lesson)

## Known gaps

- No Playwright E2E yet
- No RLS integration tests (Supabase not live)
- No simulator math fixtures yet (Phase 3)
- Visual regression / axe CI not configured
- Service worker offline caching not implemented

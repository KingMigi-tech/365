# DECISIONS

## D001 — Local-first guest persistence for Phase 1
**Decision:** Use versioned `localStorage` (`miguel365.v1`) behind repository helpers.  
**Why:** Empty repo, no Supabase credentials verified yet; still deliver Miguel’s Day 1 victory.  
**Rejected:** Blocking Phase 1 on cloud auth.

## D002 — Single dynamic lesson route
**Decision:** `/learn/[day]` + data modules.  
**Rejected:** 365 page components.

## D003 — Electric lime on midnight navy
**Decision:** Distinct education brand (lime CTA, teal/cyan info), light/dark via prefers-color-scheme, reduced-motion support.  
**Rejected:** Generic purple SaaS look; copying TradingView/Duolingo branding.

## D004 — Discovery log ≠ roadmap
**Decision:** Append-only `DISCOVERY_LOG.md` / in-app feedback; roadmap changes only on deliberate review.

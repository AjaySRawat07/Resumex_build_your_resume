# Resumix — Out-of-Scope Backlog

Items intentionally deferred outside the current phase scope so each phase stays focused and shippable.

## Roadmap after Phase 8

Build your resume. Optimise your profile. Land more interviews.

| Phase | Planned work |
| --- | --- |
| 9 · Social profile intelligence | Start with a LinkedIn or Naukri profile link, confirm screenshots and review changes for a target job. |
| 10 · Job search management | Track applications, recruiter outreach and follow-up reminders. |
| 11 · Interview preparation | Run resume-based mock interviews with technical and HR questions and evaluate answers. |

See the [Phase 9 implementation plan](PHASE_9_PROFILE_REVIEW.md) and [AI prompts with example responses](PHASE_9_AI_PROMPTS.md).

## Observed During Phase 0
- **Lighthouse Best Practices (`77/100`) — Clerk Dev Third-Party Cookie:** Clerk's development instance sets a third-party cookie on `localhost`, triggering Chrome DevTools `inspector-issues` and `third-party-cookies` deductions. In production, configuring a custom Clerk Frontend API subdomain (e.g. `clerk.<yourdomain>`) resolves third-party cookie warnings. Verify during Phase 6 & document in `docs/DEPLOY.md` (Phase 7).
- **Dark Mode Maintenance Check:** Evaluate during Phase 3A (`docs/DESIGN_PLAN.md`) whether maintaining dark mode tokens is cheap while keeping the A4 paper strictly white, or defer dark mode polish here.

## Planned Stretch Features (Phase 5C / 5D — Build Only If Explicitly Selected)
- Application Tracker Kanban (Phase 5C #9 — not selected in Phase 5C)
- ~~Version History & Snapshot Diff/Restore~~ — Implemented in Phase 8
- ~~Fit to One Page real PDF page-count tuner (Phase 5C #11)~~ — **Implemented in Phase 5C**
- Skill-Gap Radar SVG chart & 3-step plan (Phase 5C #12 — not selected in Phase 5C)
- Interview Prep & Mock Interview STAR trainer (Phase 5C #13 — not selected in Phase 5C)
- Share Page privacy toggles & cookie-free view counter (Phase 5C #14 — not selected in Phase 5C)
- Six-Second Scan layout attention estimate (Phase 5D #15)
- Optional QR Code & OG Score Card (Phase 5D #16)

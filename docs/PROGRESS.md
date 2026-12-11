# Resumix — Upgrade Progress Tracker

Branch: `upgrade/resumix-v2`

| Phase | Scope | Status | Commit | Notes |
| --- | --- | :---: | --- | --- |
| Phase 0 | Baseline measurements, docs, before-screenshots | **Done** | `cb72b5c` | Build, Lighthouse (desktop/mobile), `npm audit`, top-10 file sizes, 12 screenshots recorded. |
| Phase 1 | Truth & correctness (F-01, F-02 credit, F-04..F-08, F-13..F-15, F-23, F-24) | **Done** | `a1c8448` | All Phase 1 fixes applied; `prisma/schema.prisma` default deferred to Phase 2. |
| Phase 2 | Safety net: Jest/RTL, Playwright, CI, security, dead code (F-03, F-09, F-16, F-20, F-21) | **Done** | `db8c153` | Next 16.5.1 + Prisma 7.10.1, 28 unit tests, 5 Playwright E2E flows, CI workflow, verified CSP + HSTS, live `/api/health`, dead code removed. |
| Phase 3 | Design system & UI overhaul (Step 3A plan → Step 3B build; F-10, F-11, F-19, F-22, F-25) | **Done** | `81a729c` | Editorial Typesetting Studio tokens, Newsreader display font, rebuilt primitives, `LazyMotion`, `/design`, Hero Workbench demo, split `SectionForms` & Dashboard dialogs, 13 after-screenshots saved. |
| Phase 4 | Production AI engine: hybrid ATS, safe prompts, streaming, diff, telemetry, evals (F-17) | **Done** | `5ea5797` | 60/40 hybrid ATS scorer, XML-fenced safe prompts + `gemini-3.5-flash-lite`, `/api/ai/stream` (Stop/Retry) + `/api/ai/usage` meter, LCS `WordDiffView` + Undo, `AiUsageLog` `latencyMs`/`status`, 10-case eval suite (`10/10` live pass in `evals/results/latest.md`), 42 Jest tests, 5 E2E tests. |
| Phase 5A | Core editor: undo/redo, live design controls, DnD, keyword highlights, Cmd+K | **Done** | `ae193dd`..`0955068` | 5 feature commits: undo/redo + clear autosave (`ae193dd`), HTML+PDF design controls (`eb020ab`), `@dnd-kit` keyboard DnD (`558c0bf`), live keyword highlights + `"Fix this"` (`3df0e72`), `Ctrl/Cmd+K` palette (`0955068`); 58 Jest tests + 6 E2E flows. |
| Phase 5B | Signature AI: Quantify-It, ATS X-Ray, Resumix Copilot | **Done** | `2bfe3ab`, `5b2752a`, `48c707c` | Quantify-It grounding validator (`2bfe3ab`), lazy `pdfjs-dist` ATS X-Ray + 20-preset audit (`5/20` measured `ATS-safe` in `docs/ATS_XRAY_AUDIT.md`, `5b2752a`), streaming Resumix Copilot typed ops (`48c707c`), live 15/15 evals (`p50: 976ms`), 70 Jest tests + 7 E2E flows. |
| Phase 5C | Stretch product depth — Item #11 Fit to One Page (selected item only) | **Done** | `phase-5c` | Real exported PDF page-count tuner (`<= 6` attempts, readable floor, JD bullet trim ranker + re-check), live `1 page / 2 pages` (`Est.` / `PDF`) indicator, `Ctrl+K` action, 85 Jest tests, 8 Playwright E2E flows (`0` console/CSP errors); items #9, #10, #12–#14 left in `docs/BACKLOG.md`. |
| Phase 5D | Stretch delight (user-selected items only) | Pending | — | — |
| Phase 6 | Performance, Accessibility (`@axe-core/playwright`), SEO (F-12, F-18) | Pending | — | — |
| Phase 7 | Showcase & ship (`/architecture`, README, DEPLOY.md, RESUME_BULLETS.md, final QA) | Pending | — | — |

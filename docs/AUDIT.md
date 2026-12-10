# Resumix — Technical Audit Reference

Baseline audit recorded on `2026-12-10` prior to `upgrade/resumix-v2` work. Each phase checks these findings directly against live source code before changing anything.

## Scorecard (Before)

| Area | Score | Summary |
| --- | :---: | --- |
| Recruiter first impression | 4/10 | Strong UI shell, but missing author credit, resume mismatches, fake pricing, and personal PII in guest seeds. |
| Visual design | 8/10 | Cohesive palette and A4 rendering; undermined by static marketing badges and invented skill percentages. |
| Motion and interaction | 6/10 | `MotionConfig reducedMotion="user"` exists, but `<FadeIn>` misses `inView`, `animate-ping` ignores reduced motion, and guest editor double-renders. |
| Component quality | 6/10 | Good 8-engine template reuse; oversized `SectionForms` and `DashboardHubClient`, guest sync loop, duplicate cover-letter `Subject:`. |
| Responsiveness | 7/10 | Solid breakpoints, though 20 full DOM resumes on mobile and hover-only overlays hurt small-screen polish. |
| Accessibility | 4/10 | Unlinked `<label>` inputs in `SectionForms`, non-keyboard `<div onClick>` template cards, missing focus rings on Hero swatches/icons, contrast & heading-order deductions. |
| Performance | 5/10 | `492 kB` First Load JS on `/` (`317 kB` shared); mobile Lighthouse TBT `970 ms` on `/templates` and `750 ms` on `/`. |
| SEO and sharing | 5/10 | `robots.ts` and `sitemap.ts` exist, but `summary_large_image` has no OG images and no JSON-LD structured data. |
| Code quality | 6/10 | `tsc` and `eslint` clean, but unused UI/motion/SVG/schema files, unused `@supabase/ssr`, and unreachable persona seeds remain. |
| Security | 5/10 | Strong server-only isolation & `%PDF-` checks, but 5 High `npm audit` vulns, missing HSTS/CSP, unvalidated `avatarUrl`, and `z.unknown()` `atsFeedback`. |
| Reliability | 6/10 | Error/404/loading states present, but `/api/health` skips DB ping, fake `92%` default ATS scores, and silent auto-save errors. |
| Testing and delivery | 2/10 | Zero unit/E2E tests and zero GitHub Actions workflows. |
| Content and data | 3/10 | Residual `Aarav`, `TalentGraph`, `Stripe`, mismatched MCA/BCA dates & skills, and personal phone/email exposed in client code. |
| AI readiness | 6/10 | Real Gemini 2.5 Flash structured JSON + PDF parsing, but base64 photos sent as prompt text, no streaming, no `systemInstruction` fencing, and no eval suite. |

## Finding Index (F-01 to F-25)

| ID | Severity | Area | Summary | Planned Phase |
| --- | --- | --- | --- | :---: |
| F-01 | Critical | Content & Data | Mismatches with resume PDF (MCA 2024–2026 / BCA 2020–2023, skills, TalentGraph vs Resumix). | Phase 1 |
| F-02 | Critical | First Impression | Missing "Built by Ajay Singh Rawat" attribution, GitHub/LinkedIn links, and `/architecture` showcase. | Phase 1 (credit), Phase 7 (full) |
| F-03 | Critical | Testing & CI | Zero Jest/RTL unit tests, zero Playwright E2E tests, zero `.github/workflows/ci.yml`. | Phase 2 |
| F-04 | Critical | Privacy / Data | Real personal phone & email hardcoded in `src/types/resume.ts` (`AJAY_PERSONAL_BASE`) shipped to all guests. | Phase 1 |
| F-05 | High | Content & Data | Residual `Aarav_Resume_2026.pdf`, `/r/aarav-sharma`, `Stripe` mockups, `TalentGraph`, `"Product-Based Company"`, `support@resumix.app`. | Phase 1 |
| F-06 | High | AI Readiness | `JSON.stringify(resumeData)` sends base64 `avatarUrl` as raw text tokens into Gemini prompts; missing `.max()` input caps. | Phase 1 |
| F-07 | High | Reliability | Fake `92%` default score on unscored resumes; fake missing keywords & clickable `Apply` bullet rewrite before AI runs. | Phase 1 |
| F-08 | High | Component Bug | Circular guest `useEffect` sync loop in `ResumeEditorWorkspace.tsx` resets user-edited document title on keystrokes. | Phase 1 |
| F-09 | High | Security | 6 `npm audit` issues (5 High, 1 Moderate) across `next`/`postcss` and `prisma`/`@prisma/config`/`deepmerge-ts`/`effect`. | Phase 2 |
| F-10 | High | Accessibility | Non-keyboard `<div onClick>` template cards in `TemplateShowcaseGrid.tsx`; `focus-visible:outline-none` without rings on Hero controls. | Phase 3 |
| F-11 | High | Accessibility | Form `<label>` elements lack `htmlFor`/`id` bindings across `SectionForms.tsx`. | Phase 3 |
| F-12 | High | SEO | Missing `opengraph-image` for `/` and `/r/[slug]` despite `summary_large_image` metadata; missing JSON-LD. | Phase 6 |
| F-13 | High | Honesty | `/pricing` lists paid tiers without billing/gating; Footer shows static `"All systems operational"` pill. | Phase 1 |
| F-14 | Medium | Component Bug | Duplicate `Subject:` header when copying/downloading AI cover letters (`ai.ts` + `DashboardHubClient.tsx`). | Phase 1 |
| F-15 | Medium | Logic Bug | `inferPersonaKey()` in `useGuestResumeStore.ts` never routes to `frontend-engineer` or `backend-developer`. | Phase 1 |
| F-16 | Medium | Security | Missing HSTS & CSP headers; unvalidated `avatarUrl` string; `atsFeedback: z.unknown()`. | Phase 2 |
| F-17 | Medium | AI Readiness | Needs hybrid deterministic + semantic ATS score, `systemInstruction` + XML data fencing, streaming, diff UI, observability, and `evals/`. | Phase 4 |
| F-18 | Medium | Performance | 20 simultaneous full A4 DOM renders + `ResizeObserver`s on `/templates` (mobile TBT `970 ms`); heavy shared JS (`317 kB`). | Phase 6 |
| F-19 | Medium | Motion | Below-the-fold `<FadeIn>` omits `inView`; Footer `animate-ping` ignores `prefers-reduced-motion`. | Phase 3 |
| F-20 | Medium | Reliability | `/api/health` does not ping DB; silent cloud auto-save error without retry; document Upstash requirement in prod. | Phase 2 |
| F-21 | Medium | Code Quality | Dead UI/motion/SVG/schema files, unused `src/lib/utils.ts`, unused `@supabase/ssr`, `shadcn` in production `dependencies`. | Phase 2 |
| F-22 | Medium | Maintainability | Large monolithic files (`SectionForms.tsx` 1,290 lines, `DashboardHubClient.tsx` 847 lines). | Phase 3 |
| F-23 | Low | Consistency | Legacy `"modern-minimal"` default ID remains in Prisma schema, server actions, and editor fallbacks. | Phase 1 |
| F-24 | Low | Honesty | Hardcoded synthetic skill percentages (`[94, 88, 84, 78, 72]`) rendered regardless of user data. | Phase 1 |
| F-25 | Low | Accessibility | Muted `text-slate-400` labels fail WCAG AA contrast (`color-contrast` & `heading-order` confirmed by Lighthouse). | Phase 3 |

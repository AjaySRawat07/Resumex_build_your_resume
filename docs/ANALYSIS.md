# Resumix — Engineering Change Log & Analysis

Tracks every phase change in the `upgrade/resumix-v2` upgrade program: what changed, why, files touched, and measured before → after impact.

---

## Phase 0 — Baseline Measurement

- **What:** Created branch `upgrade/resumix-v2` from `main` (`b5848d7`), ran fresh static checks and production build, captured 12 viewport screenshots (`360px`, `768px`, `1280px` across 4 public routes), ran desktop and mobile Lighthouse audits against `next start -p 3010`, recorded `npm audit` vulnerability counts, and indexed the 10 largest files under `src/`.
- **Why:** Establish verifiable, real baseline metrics before modifying any application code so later phases (Tests/Security, Design Overhaul, AI Engine, Performance/A11y/SEO) can prove concrete improvements without guesswork.
- **Files added:**
  - `docs/AUDIT.md`
  - `docs/BASELINE.md`
  - `docs/ANALYSIS.md`
  - `docs/PROGRESS.md`
  - `docs/BACKLOG.md`
  - `docs/screens/before/*.png` (12 screenshots)
- **Before → After:**
  - Baseline documentation: None → Complete real-number baseline recorded in `docs/BASELINE.md` (zero source code modified).
  - Key confirmed baseline bottlenecks: Mobile Lighthouse Perf `72` (`/templates`, `TBT 970 ms`) and `76` (`/`, `TBT 750 ms`); A11y `94` (`color-contrast` + `heading-order`); Best Practices `77` (`third-party-cookies` + `inspector-issues`); `npm audit` `6` issues (`5 high`, `1 moderate`); `0` automated tests.

---

## Phase 1 — Truth and Correctness

Fixes addressed: **F-01, F-02 (small footer credit), F-04, F-05, F-06, F-07, F-08, F-13 (honesty), F-14, F-15 (partial + bug fix), F-23 (app code defaults), F-24**.

1. **Replaced Personal PII & Legacy Brand Seeds (`F-01`, `F-04`, `F-05`):**
   - **What & Why:** Removed hardcoded personal phone/email (`AJAY_PERSONAL_BASE`), mismatched MCA/BCA years, `"TalentGraph"` project references, `"Product-Based Company"`, `"Aarav"`, `/r/aarav-sharma`, `"Stripe"` mockups, and `support@resumix.app` so anonymous visitors never export real personal contact info and zero stale brand artifacts remain.
   - **Files:** `src/types/resume.ts`, `src/config/sample-data.ts`, `src/components/landing/HomeLandingClient.tsx`, `src/components/dashboard/DashboardHubClient.tsx`, `src/components/layout/Footer.tsx`.
   - **Before → After:** Real personal phone/email + 4 `"TalentGraph"` refs + `"Aarav"`/`"Stripe"` mockups in client bundle → 5 clearly fictional `@example.com` demo personas (`Maya Patel`, `Liam O'Connor`, `Nadia Hassan`, `Daniel Kim`, `Sofia Alvarez`), fictional `Northstar Cloud` / `/r/maya-patel` sample previews, and 0 occurrences of `aarav`, `talentgraph`, or personal PII outside `docs/`.

2. **Author Attribution & Honest Product Claims (`F-02` credit, `F-13`):**
   - **What & Why:** Added a concise `"Built by Ajay Singh Rawat"` credit with GitHub (`https://github.com/AjaySRawat07`) and LinkedIn (`https://linkedin.com/in/engineer-ajay`) in `Footer.tsx`; removed fake static `"All systems operational"` pill; labeled all `/pricing` tiers `"Preview: billing not enabled"`; replaced unverified company-logo strip and fake `94/100` Hero badge with factual product highlights (`20 A4 Templates`, `Selectable Vector PDF`, etc.).
   - **Files:** `src/components/layout/Footer.tsx`, `src/app/(public)/pricing/page.tsx`, `src/components/landing/HomeLandingClient.tsx`.
   - **Before → After:** Unattributed SaaS shell with fake billing CTAs & static uptime pill → Clear author credit, honest preview billing notice, zero invented status/social-proof badges.

3. **Prompt Sanitization & AI Input Caps (`F-06`):**
   - **What & Why:** Created server-only `sanitizeResumeForPrompt()` stripping `personalInfo.avatarUrl` (base64 images), `data:*;base64,` strings, internal IDs, and `sectionOrder` before serializing resume JSON into Gemini prompts, plus added explicit Zod `.max()` bounds across `resumeDataInputSchema` and all 5 server AI actions.
   - **Files:** `src/server/ai/sanitize-prompt-data.ts` (new), `src/actions/ai.ts`, `src/types/resume.ts`.
   - **Before → After:** Raw `JSON.stringify(resumeData)` sent 15–25 KB base64 portraits as text tokens into Gemini prompts with unbounded JD inputs → Compact prompt-safe JSON payload and explicit character/array limits on all AI inputs.

4. **Honest AI States & Guest Editor Sync Loop Fix (`F-07`, `F-08`):**
   - **What & Why:** Made `initialAtsScore` / `atsScore` nullable (`number | null`), displaying `"Not scored yet"` until Gemini actually runs; removed fake `92%` fallback, fake `+2` score bumps, fake `Kubernetes`/`CI/CD` keywords, and clickable fake `40% CI/CD` rewrite (`Apply` disabled until real rewrites exist); switched `/ats-checker` to an honest empty state with opt-in `"View Sample Report"`; broke the circular Zustand ↔ local state `useEffect` feedback loop in `ResumeEditorWorkspace.tsx` by hydrating once via `hasHydratedGuestRef` and debouncing write-backs (300ms).
   - **Files:** `src/components/editor/types.ts`, `src/components/editor/ResumeEditorWorkspace.tsx`, `src/components/editor/JobDescriptionMatchPanel.tsx`, `src/app/(protected)/resume/[id]/page.tsx`, `src/app/(public)/editor-preview/page.tsx`, `src/app/(public)/ats-checker/page.tsx`.
   - **Before → After:** Unscored resumes showed fake `92%` / `88%` scores and keystrokes overwrote guest document titles → Honest `"Not scored yet"` states, disabled `Apply` until real rewrites exist, single hydration + debounced guest persistence.

5. **Cover Letter Subject Fix, Persona Inference, Legacy Defaults & Skill Tags (`F-14`, `F-15`, `F-23`, `F-24`):**
   - **What & Why:** Removed duplicate `Subject:` prefix inside `generateCoverLetterAction` `fullText` (`DashboardHubClient` prepends `coverSubject` once on Copy/Download); verified `F-15` was already partially updated for frontend/backend, fixed its `"pm"` substring false match on `"development"` with `/\bpm\b/` and exported `inferPersonaKey`; replaced legacy `"modern-minimal"` defaults across TypeScript callers with `"white-minimalist-timeline"` (leaving `prisma/schema.prisma` untouched per Rule 5); replaced hardcoded `[94, 88, 84, 78, 72]` skill percentages with clean skill tags unless `SkillGroup.level` is explicitly set.
   - **Files:** `src/actions/ai.ts`, `src/actions/resume.ts`, `src/store/useGuestResumeStore.ts`, `src/app/(protected)/auth-sync/page.tsx`, `src/components/templates/engines/ClassicEngines.tsx`, `src/components/templates/engines/SplitEngines.tsx`, `src/components/pdf/ResumePdfDocument.tsx`, `src/components/templates/registry.ts`.
   - **Before → After:** Duplicated `Subject:` on cover-letter export, `"development"` routed to PM persona, invented skill bar percentages in HTML & PDF → Clean single `Subject:`, accurate word-boundary persona routing, clean skill tags in both HTML and vector PDF.


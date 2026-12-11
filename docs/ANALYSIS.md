# Resumix — Engineering Change Log & Final Audit Analysis

Tracks every audit finding (`F-01` to `F-25`) and every upgrade phase on `upgrade/resumix-v2`: finding, change, why, files touched, and measured before → after results.

## Master Audit Resolution Matrix (`F-01` → `F-25`)

| ID | Original Audit Issue | Change Made | Why | Measured Result | Phase |
| :---: | --- | --- | --- | --- | :---: |
| `F-01` | Resume PDF mismatches (MCA/BCA dates, TalentGraph refs) | Aligned verified MCA `2024–2026` / BCA `2020–2023` facts; purged all `"TalentGraph"` refs. | Keep project attribution truthful and consistent with resume PDF. | `0` TalentGraph references outside `docs/`. | Phase 1 |
| `F-02` | Missing author attribution & `/architecture` showcase | Added `Built by Ajay Singh Rawat` (GitHub, LinkedIn, repo) in Footer & built `/architecture` showcase page linked from header, footer, and `/`. | Make engineering craft and real metrics immediately provable to recruiters in 60s. | `/architecture` live (200, 0 axe issues, linked across header/footer/landing) + `/design` linked. | Phase 1 & 7 |
| `F-03` | Zero unit/E2E tests & zero CI workflow | Added Jest 30 + RTL, Playwright Chromium E2E, `@axe-core/playwright`, mocked evals, and `.github/workflows/ci.yml`. | Catch regressions, security bugs, and a11y breaks automatically. | **24 Jest suites (85 tests)** + **10 E2E flows** + green CI workflow. | Phase 2–7 |
| `F-04` | Real personal phone/email hardcoded in guest seeds | Replaced `AJAY_PERSONAL_BASE` with 5 clearly fictional `@example.com` personas (`Rohan Deshmukh`, etc.). | Prevent exposing real PII in client JS bundles or guest exports. | `0` occurrences of real phone/email in `src/`. | Phase 1 & 3 |
| `F-05` | Stale `Aarav`, `Stripe`, `support@resumix.app` mockups | Replaced all legacy demo names, URLs, and emails with fictional sample data. | Eliminate template leftovers and false company claims. | `0` occurrences in `src/`. | Phase 1 |
| `F-06` | Base64 `avatarUrl` serialized into Gemini prompts; unbounded inputs | Built server-only `sanitizeResumeForPrompt()` + strict Zod `.max()` input limits. | Stop wasting prompt tokens on base64 images and cap abuse payloads. | Verified by `sanitize-prompt-data.test.ts` & `resume.test.ts`. | Phase 1 |
| `F-07` | Fake `92%`/`88%` scores & clickable fake bullet rewrite | Made `atsScore` nullable (`"Not scored yet"`), disabled `Apply` until real rewrites exist, honest `/ats-checker` empty state. | Never present fabricated AI outputs as real results. | Verified in E2E Flow #1 (`"Not scored yet"` visible). | Phase 1 |
| `F-08` | Circular guest `useEffect` sync loop resetting title | Hydrated guest draft once via ref + debounced localStorage writes (300ms). | Prevent keystrokes from overwriting user edits. | Zero loop errors; verified in guest editor tests. | Phase 1 |
| `F-09` | 6 `npm audit` vulns (Next 15, PostCSS, Prisma 6) | Upgraded to Next.js `16.5.1` (`src/proxy.ts`) & Prisma `7.10.1` (`@prisma/adapter-pg`). | Patch all bundled app-runtime security vulnerabilities. | **0** bundled runtime vulnerabilities (3 CLI-only Prisma peer-dep advisories documented in `BASELINE.md`). | Phase 2 |
| `F-10` | Non-keyboard `<div onClick>` template cards & missing focus rings | Rebuilt gallery cards with accessible overlay `<button>` + visible `:focus-visible` rings. | Full WCAG 2.1 keyboard navigation from `/` to PDF export. | **0** serious/critical axe-core issues on `/templates` & `/`. | Phase 3 & 6 |
| `F-11` | Form `<label>` elements missing `htmlFor`/`id` in `SectionForms` | Rebuilt `Input`/`Textarea`/`Select` primitives with `useId()` auto-linked `htmlFor`/`id`/`aria-describedby`. | Structural screen-reader & click-to-focus accessibility across every form. | **0** axe-core label violations across all 7 tested routes. | Phase 3 |
| `F-12` | Missing OpenGraph images & JSON-LD despite `summary_large_image` | Built `src/app/opengraph-image.tsx` & `r/[slug]/opengraph-image.tsx` (`next/og`), `SoftwareApplication` JSON-LD, fixed `src/proxy.ts` public allowlist for `/robots.txt` & `/sitemap.xml`. | Rich link previews on LinkedIn/X/WhatsApp & clean crawler indexing. | Lighthouse SEO **`100`** across all 8 runs; E2E Flow #10 passes PNG + JSON-LD checks. | Phase 6 |
| `F-13` | Dishonest `/pricing` CTAs & fake `"All systems operational"` pill | Labeled all plans `"Preview: billing not enabled"`; removed fake status pill. | Honest product framing for reviewers. | Verified across `/pricing` & `Footer.tsx`. | Phase 1 |
| `F-14` | Duplicate `Subject:` in exported cover letters | Removed duplicate prefix inside `generateCoverLetterAction` `fullText`. | Clean copy/download formatting. | Verified in `actions/ai.ts` & `CoverLetterDialog.tsx`. | Phase 1 |
| `F-15` | Persona inference bug (`"pm"` matched `"development"`) | Fixed word-boundary `/\bpm\b/` matching and unit-tested all 5 personas. | Accurate onboarding role-to-seed matching. | Verified in `useGuestResumeStore.test.ts`. | Phase 1 & 2 |
| `F-16` | Missing HSTS/CSP, unvalidated `avatarUrl`, `z.unknown()` `atsFeedback` | Added enforcing HSTS + CSP in `next.config.ts`, strict `avatarUrlSchema`, and `strictAtsFeedbackSchema`. | Defense-in-depth XSS/clickjacking/payload validation. | Verified `0` CSP/console errors in Chromium E2E Flows #1–#10. | Phase 2 |
| `F-17` | Pure LLM ATS scoring, unfenced prompts, no streaming/diff/evals | Built 60/40 hybrid `ats-scorer.ts`, XML fencing, `gemini-3.5-flash-lite`, `/api/ai/stream`, `WordDiffView`, `AiUsageLog` telemetry, and 10+15 case eval suites. | Production-grade, reproducible, injection-resistant AI engineering. | **25/25** live Gemini evals passing (`latest.md`, `phase5b-latest.md`). | Phase 4 & 5B |
| `F-18` | 20 eager A4 DOM trees & heavy client bundles (Mobile Perf `72–76`) | Split `/` into Server Components + `HeroWorkbenchClient`, lazy-mounted previews (`IntersectionObserver` + `content-visibility`), dynamic-imported heavy editor panels. | Cut mobile TBT and route First Load JS dramatically. | Mobile Perf **`85–95`** (TBT `-47%` to `-65%`); `/` JS `-72.3 kB`, `/templates` `-68.8 kB`. | Phase 6 |
| `F-19` | Below-the-fold `<FadeIn>` & reduced-motion gaps | Replaced with `<LazyMotion features={domAnimation} strict>` (`m.*`), centralized `src/lib/motion.ts`, global `prefers-reduced-motion` media query. | Lighter motion bundle and strict reduced-motion respect. | Verified in `globals.css` & `MotionProvider.tsx`. | Phase 3 |
| `F-20` | `/api/health` skipped DB ping; silent cloud save errors; Upstash undocumented | Added `SELECT 1` DB ping (`503` on failure), save-error toast + `Retry` button, Upstash prod requirement in `.env.example`, `README.md`, `DEPLOY.md`. | Real health observability and resilient auto-save UX. | Verified in `src/app/api/health/__tests__/route.test.ts`. | Phase 2 & 7 |
| `F-21` | Dead UI/motion/SVG/schema files & unused runtime packages | Removed `@supabase/ssr`, `@eslint/eslintrc`, moved `shadcn` to `devDependencies`, deleted 12 dead files. | Cleaner dependency graph and maintainable repo. | Verified in `package.json` & clean lint/build. | Phase 2 |
| `F-22` | Monolithic `SectionForms.tsx` (1,290L) & `DashboardHubClient.tsx` (847L) | Split into 6 per-section forms and 3 standalone Dashboard dialogs. | Easier code review, testing, and dynamic code splitting. | Verified in `src/components/editor/sections/` & `src/components/dashboard/`. | Phase 3 |
| `F-23` | Legacy `"modern-minimal"` default template IDs | Migrated all code & `prisma/schema.prisma` default to `"white-minimalist-timeline"` + tested alias resolver. | Consistent canonical template resolution. | Verified in `registry.test.ts` & `prisma validate`. | Phase 1 & 2 |
| `F-24` | Hardcoded synthetic skill percentages (`[94, 88, 84, 78, 72]`) | Replaced with clean skill tags unless `SkillGroup.level` is user-provided. | Zero invented competency ratings. | Verified across HTML & PDF engines. | Phase 1 |
| `F-25` | Muted `slate-400` contrast & heading-order deductions | Rebuilt Editorial Typesetting Studio WCAG AA tokens, fixed sidebar contrast & heading order across templates. | WCAG 2.1 AA readability in light & dark themes. | Lighthouse A11y **`100`** on 7/8 runs (`96` mobile editor) + `0` axe serious/critical issues. | Phase 3 & 6 |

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

---

## Phase 2 — Safety Net (Tests, CI/CD, Security, Reliability & Dead-Code Cleanup)

Fixes addressed: **F-03, F-09, F-16, F-20, F-21** (plus user-approved `prisma/schema.prisma` `templateId` default update from F-23).

1. **Automated Unit & E2E Test Suite + GitHub Actions CI (`F-03`):**
   - **What & Why:** Added Jest 30 + React Testing Library (`next/jest.js`) covering pure validation, security, rate-limit, template registry, persona inference, health endpoint, and UI score-ring logic (8 suites / 28 tests, zero live DB/Gemini calls). Added Playwright (`playwright.config.ts`, `e2e/resumix.spec.ts`) covering all 5 required E2E flows against the real production server (`guest → editor → template switch → vector PDF export`, `ATS non-PDF rejection + %PDF- API check`, `protected /dashboard → /sign-in redirect`, `unknown /r/[slug] → HTTP 404`, and `360px mobile smoke test`). Added `.github/workflows/ci.yml` with npm + Playwright caching running `prisma validate`, `tsc`, `lint`, Jest, `build`, and Playwright. Also enabled direct client-side PDF export in Guest Mode (`/editor-preview`) while keeping cloud save and Gemini actions gated behind Clerk, and removed `src/app/(public)/r/[slug]/loading.tsx` so missing/private share slugs return true HTTP `404` instead of streaming a soft-404 `200`.
   - **Files:** `jest.config.ts`, `jest.setup.ts`, `src/__mocks__/server-only.ts`, `src/types/__tests__/resume.test.ts`, `src/server/ai/__tests__/rateLimit.test.ts`, `src/components/templates/__tests__/registry.test.ts`, `src/server/security/__tests__/sanitize-error.test.ts`, `src/server/ai/__tests__/sanitize-prompt-data.test.ts`, `src/store/__tests__/useGuestResumeStore.test.ts`, `src/components/shared/__tests__/CircularScore.test.tsx`, `src/app/api/health/__tests__/route.test.ts`, `playwright.config.ts`, `e2e/resumix.spec.ts`, `.github/workflows/ci.yml`, `src/components/editor/ResumeEditorWorkspace.tsx`, `src/app/(public)/r/[slug]/loading.tsx` (deleted).
   - **Before → After:** `0` automated tests and `0` CI checks → `28` Jest/RTL unit tests + `5` Playwright E2E flows + validated GitHub Actions workflow (`ci.yml`).

2. **Major Dependency Upgrades & Security Hardening (`F-09`, `F-16`):**
   - **What & Why:** With user approval, upgraded Next.js (`15.5.29` → `16.5.1`, migrated `src/middleware.ts` → `src/proxy.ts` with CI-safe fail-closed redirect fallback and native ESLint flat config, fixed 3 React 19 `react-hooks/set-state-in-effect` violations) and Prisma (`6.x` → `7.10.1` with `@prisma/adapter-pg` + `pg`, generated client in `src/generated/prisma`, updated `Resume.templateId` default to `"white-minimalist-timeline"` and synced live Supabase schema via `prisma db push`). Added enforcing `Strict-Transport-Security` + `Content-Security-Policy` in `next.config.ts` and verified in real Chromium (`0` CSP violations, `0` console errors, Clerk Sign-In/Sign-Up mounted, `@react-pdf/renderer` PDF export succeeded). Added strict `avatarUrlSchema` (`https://` `<= 2048` chars or PNG/JPEG/WebP data URI `<= 150 KB`) and `strictAtsFeedbackSchema` replacing all `z.unknown()` `atsFeedback` inputs.
   - **Files:** `package.json`, `package-lock.json`, `prisma/schema.prisma`, `prisma.config.ts`, `.gitignore`, `src/server/db/prisma.ts`, `src/proxy.ts`, `src/middleware.ts` (deleted), `eslint.config.mjs`, `next.config.ts`, `src/types/resume.ts`, `src/actions/resume.ts`, `src/components/layout/ThemeToggle.tsx`, `src/components/motion/NumberTicker.tsx`, `src/components/templates/TemplateShowcaseGrid.tsx`.
   - **Before → After:** Vulnerable Next 15 / PostCSS / `deepmerge-ts` runtime deps, missing HSTS/CSP, unvalidated `avatarUrl`, `z.unknown()` `atsFeedback` → `0` runtime/production dependency vulnerabilities (remaining upstream `effect` in Prisma CLI `devDependency` and `glob`/`minimatch` in Jest `devDependency` documented in `BASELINE.md`), enforcing CSP verified in Chrome with Clerk & PDF export, strict Zod schemas everywhere.

3. **Reliability & Production Rate-Limit Documentation (`F-20`):**
   - **What & Why:** Upgraded `GET /api/health` to execute `SELECT 1` via Prisma (`200 { database: "connected" }` or sanitized `503 { database: "unreachable" }`); added `toast.error` with inline `Retry` action and a visible mobile/desktop status-pill `Retry` button on cloud auto-save failures in `ResumeEditorWorkspace.tsx`; wired `sanitizeServerError` into `/api/ai/parse-resume`; documented explicitly in `.env.example` and `README.md` that Upstash Redis (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) is required in production.
   - **Files:** `src/app/api/health/route.ts`, `src/app/api/ai/parse-resume/route.ts`, `src/components/editor/ResumeEditorWorkspace.tsx`, `.env.example`, `README.md`.
   - **Before → After:** `/api/health` always returned `200` without touching DB and cloud auto-save failed silently → Live DB ping with `503` on failure (unit-tested), toast + clickable `Retry` on save errors, explicit production Upstash requirement.

4. **Dead Code & Unused Dependency Removal (`F-21`):**
   - **What & Why:** Removed unused `@supabase/ssr` and `@eslint/eslintrc`, moved `shadcn` CLI to `devDependencies`, removed unused legacy Phase 1 Zod schemas in `src/types/resume.ts` and unused storage helpers (`createResumeSignedUrl`, `deleteResumeFile`) in `src/server/supabase/admin.ts`, updated `DownloadPdfButton` fallback template ID to `"white-minimalist-timeline"`, and deleted 12 confirmed dead files (`ui/{card,progress,separator,tabs}.tsx`, `motion/{StaggerGroup,SubtleGridBackground}.tsx`, `src/lib/utils.ts`, `public/{file,globe,next,vercel,window}.svg`).
   - **Files:** `package.json`, `src/types/resume.ts`, `src/server/supabase/admin.ts`, `src/components/pdf/DownloadPdfButton.tsx`, plus 12 deleted files.
   - **Before → After:** Unused runtime packages, dead Phase 1 schemas, and 12 unreferenced UI/motion/SVG files in repo → Leaner dependency tree and zero confirmed dead files.

---

## Phase 3 — Design System & UI Overhaul

Fixes addressed: **F-10, F-11, F-19, F-22, F-25** (following approved `docs/DESIGN_PLAN.md` Step 3A → Step 3B).

1. **Editorial Typesetting Studio Tokens, Typography & Dark Mode (`F-25`):**
   - **What & Why:** Replaced generic indigo-SaaS palette and failing small-text contrasts (`#10B981`, `slate-400`) with 6 named WCAG-AA tokens in Tailwind v4 `@theme` (`Archival Paper #F6F4EF`, `Bond Sheet #FFFFFF`, `Carbon Ink #121417`, `Graphite Ink #4E5561` at `6.5:1+`, `Editorial Cobalt #1E40AF` at `8.5:1`, `ATS Signal Green #047857` at `5.48:1`), a 5-level warm-ink elevation scale (`shadow-e0`–`shadow-e4`), hierarchical radii (`xs`–`xl`), and `.dark` mode mirroring while isolating the white A4 paper via `.a4-paper-sheet`. Added `Newsreader` (500/600 optical display serif) alongside `Plus Jakarta Sans`, `JetBrains Mono`, and `Lora` (reserved for serif A4 templates).
   - **Files:** `docs/DESIGN_PLAN.md` (new), `src/app/globals.css`, `src/app/layout.tsx`, `src/config/navigation.ts`.
   - **Before → After:** Hard-coded `#FAF9F6`/`#4F46E5`/`shadow-[...]` literals and WCAG AA contrast deductions → Zero hard-coded app-chrome colors or shadows outside tokens, AA+ contrast across all text/badges, sequential `h1 → h2 → h3` heading order.

2. **Rebuilt Shared Primitives, `LazyMotion` System & Noindex `/design` Page (`F-11`, `F-19`):**
   - **What & Why:** Rebuilt `Button` (Carbon Ink & Editorial Cobalt variants + loading state + press physics), `Card` (3 elevations), `Input`/`Textarea`/`Select` (built-in `label`, `hint`, `error` auto-linked via React `useId()` `htmlFor`/`id` and `aria-describedby` — structurally solving **F-11**), `Dialog`/`Sheet`, `Tabs`, `Badge`, `Tooltip`, `Toast`, `Skeleton`, `EmptyState`, and `ScoreRing` (honest `null` `"Not scored yet"` state). Centralized motion presets in `src/lib/motion.ts`, switched `MotionProvider` to `<LazyMotion features={domAnimation} strict>` using `m` everywhere, retired generic `FadeIn`/`BorderBeam`/`ShimmerButton` wrappers, and shipped noindex `/design` showcasing every token and primitive state. *(Audit re-check: `F-19` `animate-ping` in `Footer.tsx` was already removed in Phase 1.)*
   - **Files:** `src/lib/motion.ts`, `src/components/motion/MotionProvider.tsx`, `src/components/ui/{button,card,input,textarea,select,dialog,sheet,tabs,badge,skeleton,sonner}.tsx`, `src/components/shared/{EmptyState,ScoreRing,CircularScore,AtsBadge,AppSidebar}.tsx`, `src/app/(public)/design/page.tsx`, `src/components/design/DesignShowcaseClient.tsx`, `src/proxy.ts`, deleted `FadeIn.tsx`/`BorderBeam.tsx`/`ShimmerButton.tsx`.
   - **Before → After:** Unlinked `<label>` inputs, full `motion` bundle, repetitive scroll fade-ups & shimmer gradients → Auto-linked accessible form controls, strict `LazyMotion`, action-driven motion only, and live `/design` reference (`robots: noindex, nofollow`).

3. **Landing Page Workbench, Keyboard-Accessible Gallery & Full Screen Overhaul (`F-10`):**
   - **What & Why:** Redesigned `/` with the asymmetric **Hero Workbench** featuring the ONE memorable interactive moment (live white A4 resume + instant template/ink switching + interactive sample **"Rewrite weak bullet"** button transforming a bullet live inside the A4 sheet while `ScoreRing` climbs `64 → 89`), Capabilities Ledger (`e0`), asymmetric Bento (including one inverted Carbon Ink panel), and underline-tab Template Shelf. Replaced `"Maya Patel"` demo seed with fictional Full-Stack AI Engineer seed **`Rohan Deshmukh`** (`rohan.deshmukh@example.com`, zero real PII). Rebuilt `TemplateShowcaseGrid.tsx` so every template preview and action is a real keyboard-focusable `<button>` (**F-10**), and overhauled `/templates`, `/editor-preview`, `/resume/[id]`, `/dashboard`, `/onboarding`, `/ats-checker`, `/pricing`, `/sign-in`, `/sign-up`, `/r/[slug]`, `error.tsx`, `not-found.tsx`, and `loading.tsx`.
   - **Files:** `src/types/resume.ts`, `src/config/sample-data.ts`, `src/components/landing/HomeLandingClient.tsx`, `src/components/layout/{Navbar,Footer,ThemeToggle}.tsx`, `src/components/templates/TemplateShowcaseGrid.tsx`, `src/components/editor/{ResumeEditorWorkspace,JobDescriptionMatchPanel}.tsx`, `src/components/pdf/DownloadPdfButton.tsx`, `src/components/resume/PublicShareView.tsx`, and route pages under `src/app/`.
   - **Before → After:** Non-keyboard `<div onClick>` template cards, missing focus rings on hero controls, 3 identical alternating feature rows → Full keyboard walkthrough from `/` → `/templates` → `/editor-preview` → `%PDF-` export verified in Chromium with `0px` horizontal overflow across `360px`/`768px`/`1280px` and 13 after-screenshots saved in `docs/screens/after-phase3/`.

4. **Monolithic Component Modularization (`F-22`):**
   - **What & Why:** Split `SectionForms.tsx` (`1,342` lines → `83`-line dispatcher + 6 per-section modules under `src/components/editor/sections/`) and extracted 3 modals out of `DashboardHubClient.tsx` (`907` lines → `544` lines + `TailorVariantDialog`, `CoverLetterDialog`, `DeleteResumeDialog`).
   - **Files:** `src/components/editor/SectionForms.tsx`, `src/components/editor/sections/{helpers,ProfileForm,SummaryForm,ExperienceForm,ProjectsForm,SkillsForm,EducationForm}.tsx`, `src/components/dashboard/{DashboardHubClient,TailorVariantDialog,CoverLetterDialog,DeleteResumeDialog}.tsx`.
   - **Before → After:** Two 900–1,340 line monoliths → Focused, independently maintainable section forms and dialogs.

---

## Phase 4 — Production-Grade AI Engine

Fixes addressed: **F-17** (and live-verified model retirement fix for `gemini-2.5-flash` → `gemini-3.5-flash-lite`).

1. **Hybrid Deterministic + Semantic ATS Scoring Engine (`F-17`):**
   - **What & Why:** Built a pure TypeScript deterministic ATS scorer (`src/server/ai/ats-scorer.ts`) with simple stemming, canonical synonym matching, and 7 reproducible checks (keyword & phrase match, section completeness, quantified bullet ratio, action-verb strength, length/density, contact completeness, and risky formatting detection). Blended deterministic output `60/40` with Gemini semantic gap analysis via `blendHybridAtsScore`, extended `strictAtsFeedbackSchema` with `deterministicScore`, `semanticScore`, and `breakdown`, and wired breakdown category bars alongside `ScoreRing` in `JobDescriptionMatchPanel.tsx` and `/api/ai/parse-resume`.
   - **Files:** `src/server/ai/ats-scorer.ts`, `src/server/ai/__tests__/ats-scorer.test.ts`, `src/types/resume.ts`, `src/actions/ai.ts`, `src/app/api/ai/parse-resume/route.ts`, `src/components/editor/JobDescriptionMatchPanel.tsx`.
   - **Before → After:** 100% LLM-guessed non-reproducible ATS scores with no breakdown → Reproducible 60/40 hybrid score (10/10 identical across repeated runs) with 7 transparent category bars.

2. **Safe XML-Fenced Prompting, Grounding Guard, Model Upgrade & Bounded Structured Runner (`F-17`):**
   - **What & Why:** Added `src/server/ai/prompts.ts` with strict `RESUMIX_SYSTEM_INSTRUCTION`, XML data fencing (`fenceXmlData` escaping closing tags), literal `[add metric]` grounding rules (zero invented employers/tools/numbers), and deterministic `checkNoNewFacts` validator. Built `runStructuredGeminiJson` (`src/server/ai/structured-runner.ts`) with `20s` hard timeout, 1 transient `503` retry, Zod validation + 1 bounded repair retry, and non-blocking `AiUsageLog` telemetry. During live eval verification, discovered Google's API returned `404` for retired `gemini-2.5-flash` on this key; migrated default `AI_MODEL` to Google's recommended `gemini-3.5-flash-lite` (configurable via server-only `GEMINI_MODEL` env var).
   - **Files:** `src/server/ai/prompts.ts`, `src/server/ai/structured-runner.ts`, `src/server/ai/client.ts`, `src/server/ai/__tests__/prompts.test.ts`, `.env.example`, plus UI copy updates in `page.tsx`, `ats-checker/page.tsx`, `pricing/page.tsx`, `CoverLetterDialog.tsx`, `JobDescriptionMatchPanel.tsx`, `HomeLandingClient.tsx`.
   - **Before → After:** Unfenced prompts, no timeouts or schema repair, deprecated model returning `404` on live calls → XML-fenced prompts with `systemInstruction`, 20s timeout + repair retry, and `10/10` live schema-pass + `10/10` prompt-injection safety on `gemini-3.5-flash-lite`.

3. **Live Streaming Route, Word-Level Diff, Accept/Reject/Undo & Usage Telemetry (`F-17`):**
   - **What & Why:** Added `POST /api/ai/stream` (`generateContentStream` for `summary`, `bullet`, and `cover_letter`) with Clerk `auth()`, Zod discriminated union, rate limits, `request.signal` abort handling, and `AiUsageLog` telemetry. Added `GET /api/ai/usage` + `AiUsageMeter` (`"N free AI actions left today"`). Added `latencyMs` and `status` (`ok | repaired | schema_error | timeout | aborted | error`) columns to `AiUsageLog` (metadata only — never resume text) and synced live Supabase Postgres via `npx prisma db push`. Built LCS word-level diff (`src/lib/word-diff.ts`, `WordDiffView.tsx`), Stop/Retry streaming client (`src/lib/ai-stream-client.ts`), and Accept/Reject/Undo controls across `JobDescriptionMatchPanel.tsx`, `SummaryForm.tsx`, `ExperienceForm.tsx`, `ProjectsForm.tsx`, and `CoverLetterDialog.tsx`.
   - **Files:** `prisma/schema.prisma`, `src/server/ai/telemetry.ts`, `src/server/ai/rateLimit.ts`, `src/proxy.ts`, `src/app/api/ai/stream/route.ts`, `src/app/api/ai/usage/route.ts`, `src/lib/word-diff.ts`, `src/lib/ai-stream-client.ts`, `src/lib/__tests__/{word-diff,ai-stream-client}.test.ts`, `src/components/shared/{WordDiffView,AiUsageMeter}.tsx`, `src/components/editor/{JobDescriptionMatchPanel,sections/SummaryForm,sections/ExperienceForm,sections/ProjectsForm}.tsx`, `src/components/dashboard/{CoverLetterDialog,DashboardHubClient}.tsx`.
   - **Before → After:** Blocking single-shot Server Actions with no cancel button, no diff, no undo, and no latency/status observability → Real-time token streaming with Stop/Retry, inline word-level diff + Accept/Reject/Undo, per-call `AiUsageLog` telemetry, and live daily quota meter.

4. **Reproducible AI Evaluation Suite & CI Integration (`F-17`):**
   - **What & Why:** Created `evals/cases.ts` (10 fictional resume + JD pairs spanning strong match, frontend, backend, PM, data analyst, fresher, career switcher, DevOps, sparse unquantified resume, and dual resume+JD prompt-injection case) and `evals/run-evals.ts` (`npm run eval` for live Gemini with polite pacing + 429/503 backoff writing `evals/results/latest.md`; `npm run eval:mock` for offline deterministic CI). Added `npm run eval:mock` to `.github/workflows/ci.yml`.
   - **Files:** `evals/cases.ts`, `evals/run-evals.ts`, `evals/results/latest.md`, `package.json`, `.github/workflows/ci.yml`.
   - **Before → After:** Zero AI evals → Live `gemini-3.5-flash-lite` report recorded in `evals/results/latest.md`: `10/10` schema-pass, `10/10` determinism, `10/10` expected score-band accuracy, `10/10` no-new-facts grounding, `10/10` prompt-injection resistance, `p50: 5216 ms`, `p95: 70005 ms` (includes transient 503 retries); CI runs mocked deterministic suite with zero live API calls.

---

## Phase 5A — Core Editor

5 modular feature commits on `upgrade/resumix-v2` (zero Prisma schema migrations required — `Resume.themeConfig` JSON stores per-resume design config):

1. **Undo/Redo History & Clear Autosave Status (`ae193dd`):**
   - **What & Why:** Built pure bounded snapshot history (`src/lib/editor-history.ts`, 50 checkpoints with `650ms` typing coalescing + forced discrete checkpoints), wired `Undo`/`Redo` toolbar controls + global `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` / `Ctrl+Y` shortcuts into `ResumeEditorWorkspace.tsx` (preserving native undo inside the JD textarea), and surfaced an always-visible `aria-live="polite"` autosave status pill (`Saved`, `Saving...`, `Saved locally`, and `Save failed` + `Retry`) across all viewports including `360px`.
   - **Files:** `src/lib/editor-history.ts`, `src/lib/__tests__/editor-history.test.ts`, `src/components/editor/ResumeEditorWorkspace.tsx`, `src/components/editor/JobDescriptionMatchPanel.tsx`.
   - **Before → After:** No editor-level undo/redo and autosave pill hidden on mobile → Full 50-step coalesced undo/redo history + always-visible autosave & retry controls.

2. **Live Design Controls with HTML + PDF Parity (`eb020ab`):**
   - **What & Why:** Added typed, Zod-validated `ResumeDesignConfig` (`fontPairing`, `fontSize`, `spacing`, `margins`, `accentColor`, `hiddenSections`) persisted per resume inside `Resume.themeConfig` and `useGuestResumeStore` (and forwarded via `/auth-sync`). Built shared `src/components/templates/design-tokens.ts` (`filterResumeDataForDesign` + `resolveDesignMetrics`) and scoped `.resumix-a4-canvas` CSS overrides + matching `ResumePdfDocument.tsx` scaling across all 3 PDF layouts so exported PDFs match the live preview while defaults render identically to baseline. Built `DesignControlsPanel.tsx` with reset-to-defaults and an all-sections-hidden warning.
   - **Files:** `src/types/resume.ts`, `src/actions/resume.ts`, `src/store/useGuestResumeStore.ts`, `src/components/templates/{design-tokens.ts,PresetTemplateRenderer.tsx,ScaledTemplatePreview.tsx}`, `src/components/templates/__tests__/design-tokens.test.ts`, `src/components/pdf/{ResumePdfDocument.tsx,generateResumePdf.ts,DownloadPdfButton.tsx}`, `src/components/editor/{DesignControlsPanel.tsx,ResumeEditorWorkspace.tsx,types.ts}`, `src/components/dashboard/DashboardHubClient.tsx`, `src/components/resume/PublicShareView.tsx`, `src/app/(protected)/{resume/[id],auth-sync}/page.tsx`, `src/app/globals.css`.
   - **Before → After:** Only accent color customizable; PDF ignored layout preferences → 6 live per-resume design controls synced identically to HTML preview, exported vector PDF, Dashboard thumbnails, and `/r/[slug]` share links, all undoable via `Ctrl+Z`.

3. **Keyboard-Accessible Drag-and-Drop Reordering (`558c0bf`):**
   - **What & Why:** Installed `@dnd-kit/core`, `@dnd-kit/sortable`, and `@dnd-kit/utilities`; built pure reorder helpers (`src/lib/reorder.ts`) and shared accessible `<SortableListContainer>` / `<SortableItemWrapper>` / `<DragHandleButton>` with `PointerSensor`, `KeyboardSensor` (`Space`/`Enter` + Arrow keys), screen-reader announcements, and Up/Down button fallbacks. Wired DnD reordering for **sections** (`DesignControlsPanel.tsx`), **experience jobs & bullets** (`ExperienceForm.tsx`), and **projects & highlights** (`ProjectsForm.tsx`).
   - **Files:** `package.json`, `package-lock.json`, `src/lib/reorder.ts`, `src/lib/__tests__/reorder.test.ts`, `src/components/editor/{SortablePrimitives.tsx,DesignControlsPanel.tsx,ResumeEditorWorkspace.tsx}`, `src/components/editor/sections/{ExperienceForm,ProjectsForm}.tsx`.
   - **Before → After:** Only button-based role reordering and zero bullet/section DnD → Drag-and-drop + full keyboard reordering for sections, jobs, projects, and bullets through the undoable state path.

4. **Live Keyword Highlighting & `"Fix this"` Rewrite Shortcut (`3df0e72`):**
   - **What & Why:** Built client-safe `src/lib/keyword-highlight.ts` (`analyzeLiveKeywords`, XSS-safe `tokenizeHighlightedText`, `evaluateBulletNeedFix`) and zero-overhead `PreviewHighlightContext.tsx` across all 8 HTML template engines (rendering untouched plain text when toggled OFF). Added a **Keywords** toggle on the live preview toolbar with a Matched/Missing legend (plus 1-click `+` skill addition and an empty-JD guidance state) and interactive `"Fix this"` / `"Rewrite"` chips on preview bullets that jump straight into the AI Bullet Enhancer targeting that exact bullet.
   - **Files:** `src/lib/keyword-highlight.ts`, `src/lib/__tests__/keyword-highlight.test.ts`, `src/components/templates/{HighlightContext.tsx,ScaledTemplatePreview.tsx,engines/ClassicEngines.tsx,engines/SplitEngines.tsx}`, `src/components/editor/{JobDescriptionMatchPanel.tsx,ResumeEditorWorkspace.tsx}`.
   - **Before → After:** Static preview with no keyword visibility and bullet enhancer hardcoded to experience #1 bullet #1 → Toggleable live keyword highlighting across all 20 templates + 1-click `"Fix this"` targeting any experience or project bullet.

5. **`Ctrl/Cmd+K` Command Palette (`0955068`):**
   - **What & Why:** Built accessible combobox/listbox `CommandPalette.tsx` (`Ctrl/Cmd+K` shortcut + top-bar button) searching across actions (export PDF, run ATS check, toggle keyword highlights, undo/redo, open Dashboard), all 8 editor sections, and all 20 templates with `↑`/`↓`/`Enter`/`Esc` keyboard control, async loading state, error banner, and empty-search recovery.
   - **Files:** `src/components/editor/CommandPalette.tsx`, `src/components/editor/__tests__/CommandPalette.test.tsx`, `src/components/editor/ResumeEditorWorkspace.tsx`, `e2e/resumix.spec.ts`.
   - **Before → After:** Mouse-driven navigation across menus → Instant keyboard-first `Ctrl/Cmd+K` command palette verified by RTL tests and Playwright E2E flow #6.

---

## Phase 5B — Signature AI Features

3 modular signature feature commits + eval/E2E/docs verification on `upgrade/resumix-v2` (zero Prisma schema migrations required):

1. **Quantify-It (`2bfe3ab`):**
   - **What & Why:** Added guided 2–3 follow-up question flow (`askQuantifyQuestionsAction` + `writeQuantifiedBulletAction`) with XML-fenced prompts (`src/server/ai/quantify-it.ts`) and a strict deterministic grounding gate (`validateQuantifyRewrite`) that rejects ANY number not present in the original bullet or non-uncertain user answers (with 1 bounded repair retry, and hard rejection if still ungrounded). Explicitly guarantees `"I don't know"` never produces an invented number. Built accessible `QuantifyItDialog.tsx` displaying user answers side-by-side next to the verified bullet + `WordDiffView`, wired into Experience, Projects, and Job Description Match.
   - **Files:** `src/server/ai/quantify-it.ts`, `src/server/ai/__tests__/quantify-it.test.ts`, `src/actions/ai.ts`, `src/components/editor/QuantifyItDialog.tsx`, `src/components/editor/__tests__/QuantifyItDialog.test.tsx`, `src/components/editor/sections/{ExperienceForm,ProjectsForm}.tsx`, `src/components/editor/JobDescriptionMatchPanel.tsx`.
   - **Before → After:** Single-shot bullet rewriter with `[add metric]` placeholders → Interactive Q&A quantifying flow with deterministic zero-fabrication metric validation (`4/4` live Gemini pass including `"I don't know"` and prompt-injection cases).

2. **ATS X-Ray & 20-Preset Measured Audit (`5b2752a`):**
   - **What & Why:** Installed `pdfjs-dist` (with same-origin worker `public/pdf.worker.min.mjs` compatible with enforcing CSP `worker-src 'self' blob:`) and built lazy-loaded browser extraction (`src/lib/ats-xray-client.ts`, dynamically imported ONLY on user click) + pure analyzer (`src/lib/ats-xray-analyzer.ts`) inspecting real exported PDFs for reading-order column splits, missing contact fields, garbled PUA/replacement glyphs, and sub-7.8pt text—with every warning linking directly to the editor tab to fix it. Ran `scripts/run-ats-xray-audit.ts` across all 20 templates (`docs/ATS_XRAY_AUDIT.md`), retired synthetic `"98% ATS Pass"` / `"ATS Friendly"` claims in `registry.ts`, and gated the gallery `"ATS-safe"` badge strictly on measured pass IDs (`5/20` clean linear single-column presets).
   - **Files:** `package.json`, `public/pdf.worker.min.mjs`, `eslint.config.mjs`, `src/proxy.ts` (added `mjs` static asset exclusion so Clerk middleware does not intercept `/pdf.worker.min.mjs`), `src/lib/ats-xray-analyzer.ts`, `src/lib/__tests__/ats-xray-analyzer.test.ts`, `src/lib/ats-xray-client.ts`, `src/components/editor/{AtsXrayPreviewPanel.tsx,ResumeEditorWorkspace.tsx}`, `scripts/run-ats-xray-audit.ts`, `docs/ATS_XRAY_AUDIT.md`, `src/components/templates/{ats-xray-results.ts,registry.ts,TemplateShowcaseGrid.tsx}`.
   - **Before → After:** Unmeasured marketing ATS claims and visual-only preview → Live `"What a person sees"` vs `"What a text extractor reads"` PDF toggle verified in real Chromium (`0` console/CSP errors) and evidence-backed `ATS-safe` gallery badges (`5/20` measured pass).

3. **Resumix Copilot (`48c707c` + typed-bucket schema refinement):**
   - **What & Why:** Built Zod discriminated-union edit operations (`replace_text`, `reorder_sections`, `toggle_section`, `set_design`) with target-ID/bounds & injection validation (`src/lib/copilot-ops.ts`), deterministic `computeResumeFingerprint` stale-proposal detection (`Outdated` badge + disabled Accept), 8-turn conversation cap, and `AiUsageMeter`. Built `POST /api/ai/copilot` streaming NDJSON explanation tokens live (with Stop support) followed by structured typed edit operations logged to `AiUsageLog`. During live eval testing, discovered a flat 14-optional-field JSON schema caused `gemini-3.5-flash-lite` to omit `newText`/`itemId` on `replace_text` (`12/15`); refactored `COPILOT_GEMINI_RESPONSE_SCHEMA` into 4 strictly-required typed buckets (`replaceTextOps`, `reorderSectionOps`, `toggleSectionOps`, `setDesignOps`) mapped through `copilotOperationSchema`, lifting live eval accuracy from `12/15` to **`15/15` (100%)**! Wired `CopilotPanel.tsx` into the editor bar, sidebar, `Ctrl/Cmd+K` Command Palette, and the Undoable history state path.
   - **Files:** `src/lib/copilot-ops.ts`, `src/lib/__tests__/copilot-ops.test.ts`, `src/lib/copilot-stream-client.ts`, `src/server/ai/copilot-prompts.ts`, `src/app/api/ai/copilot/route.ts`, `src/components/editor/{CopilotPanel.tsx,CommandPalette.tsx,ResumeEditorWorkspace.tsx}`, `src/components/editor/__tests__/CopilotPanel.test.tsx`.
   - **Before → After:** Manual per-field editing only → Natural-language Copilot side panel with live streamed explanation, typed per-change diffs, Accept/Reject/`Accept all`, `Outdated` guard, Undo support, and `11/11` live command & JD-injection pass.

4. **Phase 5B Evals & E2E Coverage:**
   - **What & Why:** Added 15-case Phase 5B eval suite (`evals/phase5b-cases.ts`, `evals/run-phase5b-evals.ts`: 4 Quantify-It + 10 Copilot commands + 1 JD prompt-injection case), wired mocked `npm run eval:5b:mock` into `.github/workflows/ci.yml`, ran live `npm run eval:5b` (`15/15` pass, `15/15` schema, `15/15` safe, `p50: 976ms`, `p95: 1148ms` in `evals/results/phase5b-latest.md`), and added Playwright E2E flow #7 verifying live ATS X-Ray `pdfjs-dist` worker execution and Copilot launch via `Ctrl+K` with `0` console/page/CSP errors.
   - **Files:** `evals/phase5b-cases.ts`, `evals/run-phase5b-evals.ts`, `evals/results/phase5b-latest.md`, `package.json`, `.github/workflows/ci.yml`, `e2e/resumix.spec.ts`.

---

## Phase 5C — Product Depth (Selected Item: #11 Fit to One Page)

Per Phase 5C selection rules, implemented ONLY the user-selected stretch item (**#11 Fit to One Page**; items #9, #10, #12, #13, and #14 remain in `docs/BACKLOG.md`, zero Prisma schema changes required):

1. **Fit to One Page (Real PDF Page-Count Truth + Safe Readable Limits + JD Bullet Trim Ranker):**
   - **What & Why:** Built pure planner & bullet ranker `src/lib/fit-to-one-page.ts` (`MAX_FIT_ATTEMPTS = 6`, `SAFE_READABLE_FLOOR = { spacing: "compact", margins: "narrow", fontSize: "compact" }`, `buildFitCandidates`, `estimateResumePageCount`, `rankBulletsToTrim`, `applyBulletTrims`, `executeFitToOnePagePlan`) and lazy browser adapter `src/lib/pdf-page-counter.ts` (dynamic `import()` for `@react-pdf/renderer`, `ResumePdfDocument`, and `pdfjs-dist` using same-origin `/pdf.worker.min.mjs`, keeping `0` static `pdfjs-dist` imports in initial bundles). Added accessible `FitToOnePageDialog.tsx` with loading progress (`Attempt X of N`), error + Retry recovery, `already_one_page` / `fitted` (auto-applied with 1-click Undo) / `needs_trim` states showing lowest-JD-value bullets with checkboxes + real PDF re-check after user acceptance. Wired a live `"1 page / 2 pages"` indicator (`· Est.` from live HTML height / heuristic vs `· PDF` once verified via Fit to One Page or ATS X-Ray), a 1-click **`Fit to 1 page`** button, and `"Fit resume to one page"` inside `Ctrl/Cmd+K` Command Palette (`CommandPalette.tsx`).
   - **Files:** `src/lib/fit-to-one-page.ts`, `src/lib/__tests__/fit-to-one-page.test.ts`, `src/lib/pdf-page-counter.ts`, `src/components/editor/FitToOnePageDialog.tsx`, `src/components/editor/__tests__/FitToOnePageDialog.test.tsx`, `src/components/templates/ScaledTemplatePreview.tsx`, `src/components/editor/CommandPalette.tsx`, `src/components/editor/ResumeEditorWorkspace.tsx`, `e2e/resumix.spec.ts`.
   - **Before → After:** No live page-count indicator and manual trial-and-error exporting PDFs to check overflow → Live `"1 page / 2 pages"` indicator (`Est.` vs verified `PDF`), one-button real-PDF Fit to One Page (`<= 6` attempts down to readable minimum), JD-aware bullet trim suggestions with explicit user acceptance + re-check, 85/85 Jest tests (`+15` new), and 8/8 Playwright Chromium E2E flows (`0` console/page/CSP errors, `<= 2px` overflow at `360px`).

---

## Phase 6 — Performance, Accessibility & SEO (`F-12`, `F-18`)

Measured local production build before editing (`Perf`: `/` mobile `79`, `/templates` mobile `83`; `A11y`: `95–97` with nested `<main>` landmarks, `label-content-name-mismatch`, and template sidebar contrast issues; `SEO`: `91–92` because `src/proxy.ts` blocked `/robots.txt`), then resolved every measured bottleneck:

1. **Performance (`F-18`) — Server Component Split, Lazy Template Previews & Dynamic Editor Panels:**
   - **What & Why:** Split the monolithic client `HomeLandingClient.tsx` into a compact `HeroWorkbenchClient.tsx` island + pure React Server Components in `src/app/(public)/page.tsx`, and deferred below-the-fold template cards via `LazyHomeTemplateShowcase.tsx` (`IntersectionObserver` + `next/dynamic`). Added `lazy` (`IntersectionObserver` + CSS `content-visibility: auto; contain-intrinsic-size`) to `ScaledTemplatePreview.tsx` so `/templates` only mounts cards #1–#2 immediately and defers #3–#20 until scrolled near view. Dynamic-imported `SectionForms`, `DesignControlsPanel`, `AtsXrayPreviewPanel`, `CommandPalette`, `CopilotPanel`, and `FitToOnePageDialog` in `ResumeEditorWorkspace.tsx` (gating dialogs/side-panel until opened). Replaced the profile avatar `<img>` in `ProfileForm.tsx` with `next/image` (`unoptimized`) and tuned `next/font` weights with `preload: false` on template-only `Lora`.
   - **Files:** `src/app/(public)/page.tsx`, `src/components/landing/{HeroWorkbenchClient.tsx,LazyHomeTemplateShowcase.tsx}` (removed `HomeLandingClient.tsx`), `src/components/templates/{ScaledTemplatePreview.tsx,TemplateShowcaseGrid.tsx}`, `src/components/editor/ResumeEditorWorkspace.tsx`, `src/components/editor/sections/ProfileForm.tsx`, `src/app/layout.tsx`.
   - **Before → After:** Mobile Performance jumped from `76 / 72 / 82 / 84` (Phase 0) to **`90 / 85 / 95 / 95`** (Phase 6), Desktop Performance hit **`99 / 100 / 100 / 100`**, mobile TBT dropped **47%–65%** across all 4 routes, and `/editor-preview` gzipped JS dropped `-31.8 kB` (`466.4 kB → 434.6 kB`).

2. **Accessibility (`@axe-core/playwright` + WCAG 2.0/2.1 AA):**
   - **What & Why:** Installed `@axe-core/playwright` and added E2E flow #9 asserting **0** `serious` or `critical` WCAG 2.0/2.1 AA violations across `/`, `/templates`, `/ats-checker`, `/editor-preview`, `/onboarding`, and `/pricing`. Fixed all root causes found by axe + Lighthouse: replaced 5 nested `<main>` column containers in `SplitEngines.tsx` with `<div>` (eliminating duplicate main landmarks), switched `TemplateShowcaseGrid.tsx` preview cards to the accessible sibling overlay-button pattern + `inertPreview` (eliminating `label-content-name-mismatch` and duplicate miniature heading trees), removed `aria-label` mismatch on `/editor-preview` Commands/Copilot buttons (`sr-only md:not-sr-only`), removed `opacity-80` on the page-count indicator, bumped Undo/Redo touch targets to `32x32px` with spacing, and darkened low-contrast sidebar/header palette tones in `SplitEngines.tsx` & `registry.ts` to `>= 4.5:1`.
   - **Files:** `package.json`, `e2e/resumix.spec.ts`, `src/components/templates/engines/SplitEngines.tsx`, `src/components/templates/registry.ts`, `src/components/templates/TemplateShowcaseGrid.tsx`, `src/components/editor/ResumeEditorWorkspace.tsx`.
   - **Before → After:** Lighthouse A11y rose from `94–96` to **`100` on 7/8 runs (`96` on `/editor-preview` mobile)** with **0** serious/critical axe-core violations across all 6 core routes.

3. **SEO (`F-12`) — OpenGraph Images, JSON-LD, Proxy Allowlist & Unique Metadata:**
   - **What & Why:** Added `"/robots.txt"`, `"/sitemap.xml"`, `"/opengraph-image(.*)"`, and `"/twitter-image(.*)"` to `isPublicRoute` in `src/proxy.ts` (fixing Lighthouse `robots-txt` failure immediately) and disallowed `/design` in `src/app/robots.ts`. Created editorial `next/og` `ImageResponse` cards at `src/app/opengraph-image.tsx` (static 1200×630 PNG) and `src/app/(public)/r/[slug]/opengraph-image.tsx` (`force-dynamic`, `isPublic: true` only, zero personal phone/email exposed). Wired `og:image` / `twitter:image` defaults in `src/lib/seo.ts`, embedded `SoftwareApplication` JSON-LD on `/`, fixed stale `"6 Curated Layouts"` metadata on `/templates` → `"20 A4 Resume Templates"`, added unique titles/descriptions for `/pricing`, `/editor-preview`, `/sign-in`, `/sign-up`, and `noindex` on auth/private routes, and added E2E flow #10 verifying all SEO artifacts end-to-end.
   - **Files:** `src/proxy.ts`, `src/app/robots.ts`, `src/app/opengraph-image.tsx`, `src/app/(public)/r/[slug]/opengraph-image.tsx`, `src/app/(public)/r/[slug]/page.tsx`, `src/lib/seo.ts`, `src/app/(public)/page.tsx`, `src/app/(public)/templates/layout.tsx`, `src/app/(public)/pricing/page.tsx`, `src/app/(public)/editor-preview/layout.tsx`, `src/app/(auth)/{sign-in/[[...sign-in]],sign-up/[[...sign-up]]}/page.tsx`, `src/app/(protected)/{dashboard,resume/[id]}/page.tsx`, `e2e/resumix.spec.ts`.
   - **Before → After:** Lighthouse SEO jumped from `91–92` (blocked `robots.txt`, missing OG images & JSON-LD) to **`100` across all 8 runs** with verified PNG OG images, `SoftwareApplication` JSON-LD, and unique metadata across every route.

---

## Phase 7 — Showcase & Ship (`F-02` Full)

1. **`/architecture` Engineering Deep-Dive Page & Navigation Links (`F-02`):**
   - **What & Why:** Built `src/app/(public)/architecture/page.tsx` as a fast Server Component documenting Resumix's problem/goals, inline SVG system architecture diagram, 5-stage AI pipeline, 8-engine dual HTML/PDF renderer, security/rate-limiting layers, real Phase 0 → Phase 6 benchmarks, live eval reports (`10/10` + `15/15` + `5/20` ATS X-Ray), key engineering trade-offs, and next steps—with direct links to `/design`, GitHub, LinkedIn, and the source repository. Linked `/architecture` from the top Navbar (`PUBLIC_NAV_LINKS`), Footer (`Resources`), landing page (`/`), `src/proxy.ts`, `robots.ts`, and `sitemap.ts`, and polished the Footer `"Built by Ajay Singh Rawat · GitHub · LinkedIn · Source repo"` credit. *(Optional `/r/ajay-singh-rawat` skipped per user selection to keep personal resume private.)*
   - **Files:** `src/app/(public)/architecture/page.tsx`, `src/config/navigation.ts`, `src/components/layout/Footer.tsx`, `src/app/(public)/page.tsx`, `src/proxy.ts`, `src/app/robots.ts`, `src/app/sitemap.ts`, `e2e/resumix.spec.ts`.
   - **Before → After:** No technical breakdown for hiring reviewers → Dedicated recruiter-ready `/architecture` showcase linked site-wide, verified by Playwright 360px smoke, `@axe-core/playwright`, SEO E2E, and automated broken-link/responsive QA.

2. **Portfolio Documentation Suite (`README.md`, `.env.example`, `DEPLOY.md`, `RESUME_BULLETS.md`, Final `ANALYSIS.md`):**
   - **What & Why:** Rewrote `README.md` with real screenshots, Mermaid system diagram, verified Lighthouse/eval/test tables, full local setup, complete `.env.example` variable guide, script index, and honest known limits. Added `docs/DEPLOY.md` (Vercel + Clerk production custom domain + Supabase + Upstash checklist, no deployment executed), `docs/RESUME_BULLETS.md` (4 evidence-backed resume bullets + 30-second pitch), and the `F-01` → `F-25` Master Audit Resolution Matrix in `docs/ANALYSIS.md`.
   - **Files:** `README.md`, `.env.example`, `docs/DEPLOY.md`, `docs/RESUME_BULLETS.md`, `docs/ANALYSIS.md`, `docs/PROGRESS.md`, `docs/screens/final/architecture-*.png`.
   - **Before → After:** Outdated Phase 2/5 README referencing 6 templates and `gemini-2.5-flash` with no deployment guide or resume summary → Accurate, recruiter-ready portfolio repository backed end-to-end by verified local checks.










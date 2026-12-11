# Resumix — AI Resume Builder & ATS Optimizer

**Resumix** is a full-stack AI resume studio and ATS analyzer built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Prisma 7 + Supabase PostgreSQL**, **Clerk**, **Google Gemini Flash**, **`@react-pdf/renderer`**, and **`pdfjs-dist`**.

Visitors can explore all **20 A4 templates**, customize typography/margins, run **ATS X-Ray** real-PDF text inspection, run **Fit to One Page**, and export **selectable vector PDFs** with **zero login required**, then seamlessly migrate their draft into a cloud workspace via `/auth-sync` to run grounded Gemini AI workflows and manage role-specific resume variants.

- **Built by:** Ajay Singh Rawat — [GitHub](https://github.com/AjaySRawat07) · [LinkedIn](https://linkedin.com/in/engineer-ajay)
- **Live Engineering Deep Dive (in app):** `/architecture` · **Design Tokens:** `/design`

---

## Screenshots

| Editorial Hero Workbench (`/`) | 20-Template Gallery (`/templates`) |
| :---: | :---: |
| ![Resumix Landing Hero Workbench](docs/screens/after-phase3/home-1280.png) | ![Resumix 20-Template Gallery](docs/screens/after-phase3/templates-1280.png) |

| 3-Panel AI Studio Editor (`/editor-preview`) | Engineering Showcase (`/architecture`) |
| :---: | :---: |
| ![Resumix 3-Panel AI Editor](docs/screens/after-phase3/editor-preview-1280.png) | ![Resumix Architecture & Benchmarks](docs/screens/final/architecture-1280.png) |

---

## Key Features

### Editorial Editor & Dual HTML/PDF Rendering
- **20 A4 Presets Across 8 Composable Engines (`/templates`):** Single-column ATS classics, high-density developer layouts, student CVs, modern photo layouts, and executive dual-column engines driven by one shared `TemplatePresetConfig` + `design-tokens.ts` layer so browser previews and exported `@react-pdf/renderer` PDFs stay in lockstep.
- **Core Editor Power Tools (`/editor-preview`, `/resume/[id]`):** 50-step coalesced Undo/Redo (`Ctrl/Cmd+Z`), live per-resume design controls (font pairing, font size, spacing, margins, accent ink, section visibility), keyboard-accessible `@dnd-kit` reordering (sections, jobs, projects, bullets), live client-side JD keyword highlighting with `"Fix this"` shortcuts, and a `Ctrl/Cmd+K` Command Palette.
- **Fit to One Page (Real PDF Truth):** Measures actual exported PDF pages using lazy-loaded `pdfjs-dist` in at most **6** safe layout attempts without shrinking text below readable limits (`compact` spacing, `narrow` margins, `0.91x` compact font). When content still overflows 1 page, ranks lowest-JD-value bullets for explicit user acceptance and re-verifies the real PDF.
- **ATS X-Ray & Measured Badges:** Toggle between *"What a person sees"* and *"What a text extractor reads"* to inspect real plain-text extraction order, contact readability, glyph integrity, and sub-`7.8pt` text. An automated 20-preset audit ([docs/ATS_XRAY_AUDIT.md](docs/ATS_XRAY_AUDIT.md)) awards the gallery **`ATS-safe`** badge strictly to the **5/20** clean linear single-column presets.

### Production AI Engine (Server-Only, Grounded & Evaluated)
- **60/40 Hybrid ATS Scoring:** Combines a unit-tested deterministic 7-factor TypeScript scorer (`src/server/ai/ats-scorer.ts`) with Gemini semantic gap analysis so identical inputs produce identical deterministic baselines.
- **Safe Prompting & Streaming:** All user resume/JD text is sanitized (`sanitizeResumeForPrompt` strips base64 avatars and IDs), XML-fenced with strict `systemInstruction`, validated via Zod with 1 bounded repair retry, and streamed via `POST /api/ai/stream` & `POST /api/ai/copilot` with `AbortController` **Stop** cancellation and word-level LCS diffs (`WordDiffView`).
- **Quantify-It:** Asks 2–3 focused questions per weak bullet, writes one crisp rewrite, and deterministically rejects any number absent from the original bullet or non-uncertain user answers (`"I don't know"` never invents numbers).
- **Resumix Copilot:** Slide-over assistant returning Zod discriminated-union edit operations (`replace_text`, `reorder_sections`, `toggle_section`, `set_design`) with per-change diffs, `Outdated` fingerprint guard, 8-turn cap, and Undo support.
- **Free AI ATS PDF Checker (`/ats-checker`):** Validates PDFs server-side (`<= 5 MB`, `application/pdf`, `%PDF-` magic header bytes) and parses them directly into the editor via Gemini multimodal input.

### Cloud Hub & Recruiter Sharing
- **Guest-First Sandbox → Cloud Sync:** Drafts persist in `localStorage` (`resumix_guest_draft`) and migrate automatically into Supabase Postgres on Clerk sign-in via `/auth-sync`.
- **Master Resume Hub (`/dashboard`) & Public Links (`/r/[slug]`):** Branch job-tailored variants, generate 1-click AI cover letters, and toggle public share links with dynamic `next/og` OpenGraph cards (exposing strictly `isPublic: true` resumes with internal notes stripped).

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Client["Browser Client (Zero Server Secrets)"]
    UI["Guest & Studio UI\n(Zustand + 20 A4 Templates + Undo/DnD)"]
    PDF["Lazy @react-pdf/renderer\n+ Lazy pdfjs-dist Worker"]
    UI --> PDF
  end

  subgraph Next["Next.js 16 App Router"]
    Proxy["src/proxy.ts (Clerk Auth)\n+ Enforcing HSTS & CSP"]
    Routes["Server Actions (CRUD/AI)\n/api/ai/stream · /api/ai/copilot\n/api/ai/parse-resume · /api/health"]
    Proxy --> Routes
  end

  subgraph Core["Server-Only AI & Safety Core"]
    San["sanitizeResumeForPrompt\n+ 7-Factor ats-scorer.ts"]
    Guard["XML Fencing · Zod Repair\nQuantify-It & Copilot Gates"]
    RL["Upstash Redis / Prisma Quota\n+ AiUsageLog Telemetry"]
    San --> Guard --> RL
  end

  subgraph Infra["External Services"]
    Gemini["Google Gemini Flash\n(gemini-3.5-flash-lite)"]
    DB["Supabase Postgres (Prisma 7)\n+ Private Storage"]
  end

  UI --> Proxy
  Routes --> San
  Guard --> Gemini
  Routes --> DB
  RL --> DB
```

---

## Verified Benchmarks & Evaluation Results

All numbers below are measured directly on this repository ([docs/BASELINE.md](docs/BASELINE.md), [evals/results/latest.md](evals/results/latest.md), [evals/results/phase5b-latest.md](evals/results/phase5b-latest.md)):

| Category | Metric | Measured Result |
| --- | --- | --- |
| **Lighthouse Desktop** | Performance / A11y / SEO (`/`, `/templates`, `/ats-checker`, `/editor-preview`) | **99–100** Perf · **100** A11y · **100** SEO |
| **Lighthouse Mobile** | Performance / TBT (`/`, `/templates`, `/ats-checker`, `/editor-preview`) | **90 / 85 / 95 / 95** (TBT cut **47%–65%** vs Phase 0) |
| **Accessibility** | `@axe-core/playwright` across 7 public/guest routes | **0** serious or critical WCAG 2.0/2.1 AA violations |
| **Automated Tests** | Jest + RTL unit/component suites & Playwright Chromium E2E | **24 suites (85 tests)** + **10 E2E flows** |
| **Live AI Evals (Phase 4)** | 10 ATS + prompt-injection cases (`gemini-3.5-flash-lite`) | **10/10** schema · **10/10** deterministic · **10/10** injection-safe |
| **Live AI Evals (Phase 5B)** | 4 Quantify-It + 11 Copilot cases (`gemini-3.5-flash-lite`) | **15/15 (100%)** · `p50: 976 ms` · `p95: 1148 ms` |
| **ATS X-Ray Audit** | Real `pdfjs-dist` extraction across all 20 exported PDFs | **5/20** linear templates earned measured `ATS-safe` |
| **Runtime Security** | Bundled app dependencies & client secret scan | **0** bundled runtime vulns (3 CLI-only Prisma peer-dep advisories documented) · **0** leaked keys |

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env.local` from `.env.example`:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase, Clerk, and Gemini keys (Upstash Redis is optional locally and **required in production**).

3. **Generate Prisma client & sync schema:**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

---

## Environment Variables (`.env.example`)

| Variable | Scope | Required | Purpose |
| --- | :---: | :---: | --- |
| `NEXT_PUBLIC_APP_URL` | Public | Prod | Canonical origin for `sitemap.xml`, `robots.txt`, JSON-LD, and OpenGraph tags. |
| `DATABASE_URL` | Server-only | Cloud/AI | Supabase PostgreSQL transaction pooler URL used by Prisma 7 (`@prisma/adapter-pg`). |
| `DIRECT_URL` | Server-only | Migrations | Direct Supabase PostgreSQL connection URL used by `prisma.config.ts` (`db push`/`migrate`). |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Optional | Supabase project URL for optional PDF archiving. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Optional | Admin key for archiving signed-in users' uploaded PDFs to private `resume-uploads` bucket. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public | Auth | Clerk publishable key (`pk_test_` locally, `pk_live_` in production). |
| `CLERK_SECRET_KEY` | Server-only | Auth | Clerk secret key for `src/proxy.ts` and Server Action `auth()` verification. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Public | Optional | Embedded sign-in route (`/sign-in`). |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Public | Optional | Embedded sign-up route (`/sign-up`). |
| `GEMINI_API_KEY` | Server-only | AI | Google Gemini API key (`@google/genai`, strictly server-only). |
| `GEMINI_MODEL` | Server-only | Optional | Model override (defaults to `gemini-3.5-flash-lite`). |
| `UPSTASH_REDIS_REST_URL` | Server-only | **Prod** | Upstash Redis REST endpoint for multi-instance distributed rate limiting. |
| `UPSTASH_REDIS_REST_TOKEN` | Server-only | **Prod** | Upstash Redis REST token. Falls back to Prisma + in-memory IP limiter locally when unset. |

---

## Scripts, Tests & Eval Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js 16 Turbopack dev server. |
| `npm run build` | Compile & type-check production bundle (`.next`). |
| `npm run start` | Serve the compiled production build locally. |
| `npm run lint` | Run ESLint 9 flat config across `src/`, `evals/`, and `e2e/`. |
| `npx tsc --noEmit` | Strict TypeScript type-check. |
| `npx prisma validate` | Validate `prisma/schema.prisma`. |
| `npm test -- --ci` | Run all 24 Jest + React Testing Library suites (85 tests, zero live network calls). |
| `npm run test:e2e` | Run all 10 Playwright Chromium E2E flows (incl. `@axe-core/playwright` & SEO). |
| `npm run eval:mock` | Offline deterministic CI check for the 10 Phase 4 ATS/injection eval cases. |
| `npm run eval` | Live Gemini API run for Phase 4 evals (writes `evals/results/latest.md`). |
| `npm run eval:5b:mock` | Offline deterministic CI check for the 15 Phase 5B Quantify-It & Copilot eval cases. |
| `npm run eval:5b` | Live Gemini API run for Phase 5B evals (writes `evals/results/phase5b-latest.md`). |
| `npm run audit:xray` | Render all 20 templates to vector PDFs and regenerate `docs/ATS_XRAY_AUDIT.md`. |

---

## Known Limits

- **Local Lighthouse Best Practices (`77`):** On `localhost` / `127.0.0.1`, Clerk's development instance sets one third-party cookie (`_cfuvid` on `*.clerk.accounts.dev`), triggering `-23` points across `third-party-cookies` and DevTools `inspector-issues`. Binding a first-party Clerk custom Frontend API domain in production resolves this ([docs/DEPLOY.md](docs/DEPLOY.md)).
- **Serverless Rate Limiting Requires Upstash:** The built-in in-memory IP fallback for guest `/api/ai/parse-resume` scans is only accurate on a single Node process; production deployments on Vercel must configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
- **Two-Column PDFs vs. Linear Extractors:** As measured in [docs/ATS_XRAY_AUDIT.md](docs/ATS_XRAY_AUDIT.md), two-column and sidebar templates naturally trigger a column jump in raw plain-text extractors. Only the 5 verified linear single-column presets display the `ATS-safe` gallery badge.
- **Preview Pricing:** `/pricing` is labeled `"Preview: billing not enabled"`; Stripe/payment processing is intentionally out of scope.
- **Dev/CLI-Only `npm audit` Advisories:** Zero vulnerabilities exist in bundled Next.js server or browser runtime packages. Three upstream `high` entries in Prisma 7's CLI (`prisma -> @prisma/config -> effect <=3.22.0`, `GHSA-7589-6fvf-x4pw` — also surfaced by `npm audit --omit=dev` because `@prisma/client` lists `prisma` as a peer dependency) and 18 `moderate` entries in Jest 30 (`glob`/`minimatch`) are CLI/test-only and never bundled into the app runtime ([docs/BASELINE.md](docs/BASELINE.md)).

---

## Documentation Index

- [docs/ANALYSIS.md](docs/ANALYSIS.md) — Complete `F-01` → `F-25` audit resolution table & phase-by-phase engineering log.
- [docs/BASELINE.md](docs/BASELINE.md) — Real Phase 0 vs. Phase 6 Lighthouse, First Load JS, and `npm audit` measurements.
- [docs/DESIGN_PLAN.md](docs/DESIGN_PLAN.md) — Editorial Typesetting Studio token & motion architecture.
- [docs/ATS_XRAY_AUDIT.md](docs/ATS_XRAY_AUDIT.md) — Measured 20-template PDF text-extraction report.
- [docs/DEPLOY.md](docs/DEPLOY.md) — Production Vercel + Clerk + Supabase + Upstash launch checklist.
- [docs/RESUME_BULLETS.md](docs/RESUME_BULLETS.md) — Evidence-backed resume bullets and 30-second pitch.
- [docs/BACKLOG.md](docs/BACKLOG.md) — Intentionally deferred stretch items.

# Resumix — AI Resume Builder & ATS Optimizer

**Resumix** is a full-stack AI resume studio and ATS analyzer built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Prisma 7 + Supabase PostgreSQL**, **Clerk**, **Google Gemini Flash**, **`@react-pdf/renderer`**, and **`pdfjs-dist`**.

Guests can run two resume scans, including evaluations against suggested roles. Sign in for the editor, saved versions, additional scans, PDF export and shared links.

- **Built by:** Ajay Singh Rawat — [GitHub](https://github.com/AjaySRawat07) · [LinkedIn](https://linkedin.com/in/engineer-ajay)

---

## Screenshots

| Editorial Hero Workbench (`/`) | 20-Template Gallery (`/templates`) |
| :---: | :---: |
| ![Resumix Landing Hero Workbench](docs/screens/after-phase3/home-1280.png) | ![Resumix 20-Template Gallery](docs/screens/after-phase3/templates-1280.png) |

![Resumix 3-Panel AI Editor](docs/screens/after-phase3/editor-preview-1280.png)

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
- **ATS checker** at `/ats-checker` accepts PDF or text. PDF.js extracts selectable text on the server. Gemini adds structured import and semantic feedback. A provider failure still returns a deterministic report.

### Cloud Hub & Recruiter Sharing
- **Local preview** saves a browser draft until cloud sync or sign-out. Choose Save to Cloud to import the draft through `/auth-sync`.
- **Resume hub** at `/dashboard` manages variants, cover letters and sharing. Signed-in readers can view only enabled links under `/r/[slug]`.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Client["Browser Client (Zero Server Secrets)"]
    UI["Preview & Studio UI\n(Zustand + 20 A4 Templates + Undo/DnD)"]
    PDF["Lazy @react-pdf/renderer\n+ Lazy pdfjs-dist Worker"]
    UI --> PDF
  end

  subgraph Next["Next.js 16 App Router"]
    Proxy["src/proxy.ts (Clerk Auth)\n+ Enforcing HSTS & CSP"]
    Routes["Server Actions (CRUD/AI)\n/api/ai/stream · /api/ai/copilot\n/api/ai/parse-resume · /api/ai/profile-snapshot\n/api/ai/profile-job · /api/ai/profile-review\n/api/health"]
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
| **Accessibility** | Playwright and axe on the landing page and five signed-in pages | No serious or critical violations in the test build |
| **Automated tests** | Jest, React Testing Library and Playwright | See [scan verification](docs/SCAN_VERIFICATION.md) |
| **Live AI Evals (Phase 4)** | 10 ATS + prompt-injection cases (`gemini-3.5-flash-lite`) | **10/10** schema · **10/10** deterministic · **10/10** injection-safe |
| **Live AI Evals (Phase 5B)** | 4 Quantify-It + 11 Copilot cases (`gemini-3.5-flash-lite`) | **15/15 (100%)** · `p50: 976 ms` · `p95: 1148 ms` |
| **ATS X-Ray Audit** | Real `pdfjs-dist` extraction across all 20 exported PDFs | **5/20** linear templates earned measured `ATS-safe` |
| **Runtime Security** | Bundled app dependencies & client secret scan | Zero npm audit findings. The local Gemini key was absent from the browser bundle. |

---

## Environment Variables (`.env.example`)

| Variable | Scope | Required | Purpose |
| --- | :---: | :---: | --- |
| `NEXT_PUBLIC_APP_URL` | Public | Auto on Vercel | Canonical origin for `sitemap.xml`, `robots.txt`, JSON-LD, and OpenGraph tags. |
| `DATABASE_URL` | Server-only | Cloud/AI | Supabase PostgreSQL transaction pooler URL used by Prisma 7 (`@prisma/adapter-pg`). |
| `DIRECT_URL` | Server-only | Migrations | Direct Supabase PostgreSQL connection URL used by `prisma.config.ts` (`db push`/`migrate`). |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Optional | Supabase project URL for optional PDF archiving. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Optional | Admin key for archiving signed-in users' uploaded PDFs to private `resume-uploads` bucket. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public | Auth | Clerk publishable key (`pk_test_` locally, `pk_live_` in production). |
| `CLERK_SECRET_KEY` | Server-only | Auth | Clerk secret key for `src/proxy.ts` and Server Action `auth()` verification. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Public | Optional | Embedded sign-in route (`/login`). |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Public | Optional | Embedded sign-up route (`/sign-up`). |
| `GEMINI_API_KEY` | Server-only | AI | Google Gemini API key (`@google/genai`, strictly server-only). |
| `GEMINI_MODEL` | Server-only | Optional | Model override (defaults to `gemini-3.5-flash-lite`). |
| `GEMINI_FALLBACK_API_KEY` | Server-only | Optional | Second Gemini account. Uses the same model as the primary key and takes priority over OpenAI. Leave the OpenAI settings blank for Gemini-only operation. |
| `OPENAI_API_KEY` and `OPENAI_FALLBACK_MODEL` | Server-only | Optional | Set both to allow a second provider to process AI prompts, including resume and job text. Use a Chat Completions model with JSON object support. |
| `FEEDBACK_EMAIL_USER` and `FEEDBACK_EMAIL_APP_PASSWORD` | Server-only | Optional | Gmail sender and its app password for Nodemailer. |
| `FEEDBACK_EMAIL_TO` | Server-only | Optional | One feedback inbox. Defaults to the sender address. |
| `GUEST_LIMIT_SECRET` | Server-only | Optional | Stable secret for signing guest review cookies. Use the same value on every app instance. |
| `UPSTASH_REDIS_REST_URL` | Server-only | Optional | Upstash Redis REST endpoint for multi-instance distributed rate limiting. |
| `UPSTASH_REDIS_REST_TOKEN` | Server-only | Optional | Upstash Redis REST token. Falls back to Prisma + per-instance burst limits when unset. |

---

## Phase 8 · Resume intelligence

Open a saved resume and use **AI Match** to enter a job description. **Tailor to job** prepares suggested edits. Select changes individually or select all, compare highlighted text and apply only what you approve. Closing the review discards the proposal. If AI is unavailable, a limited set of skill ordering and action verb edits can still be proposed.

Both sides of the comparison use the same job description and the same rules-based scorer. The baseline starts with the opened document and resets to the previous draft when applying or restoring. The AI review in **Run AI ATS match** is separate. Reordering skills may improve readability without increasing the score.

**Version history** lets you name a saved copy, compare it with the current draft and restore it. Approval saves both the previous draft and the approved one. Restore saves the outgoing draft first. The newest 20 versions per resume include text, title, job description, template and layout. They exclude sharing preferences and public URLs. Deleting a resume also removes its saved versions.

### Database setup

For a database with the existing Resume table, apply [the Phase 8 SQL](prisma/phase8.sql) once using the database owner before enabling cloud version saves. The script creates a table with row-level security and a cascading foreign key. The server database role needs access to the new table. Regenerate the Prisma client with `npx prisma generate` after installing dependencies. The browser tests use a separate in-memory PostgreSQL database and synthetic resumes.

## Phase 9 · Social profile intelligence

Signed-in users can review and refine their **LinkedIn** and **Naukri** profiles at `/profile-review` through a calm 3-step flow (**Check link → Confirm snapshot → Review & approve edits**) without social login, scraping, or external publishing. Drafts and screenshots stay strictly in page memory with separate state per platform.

- **Local link validation & provenance (`src/lib/profile-source.ts`):** Validates HTTPS member links locally (no AI quota), strips tracking parameters, rejects lookalike hosts and non-member LinkedIn paths, treats Naukri links as local references, deduplicates overlapping screenshots, and flags conflicting profile handles before merging.
- **Consented screenshot transcription (`POST /api/ai/profile-snapshot`):** Validates PNG/JPEG/WebP magic bytes, 3 MB size cap, and decoded pixel limits server-side, reserves one quota allowance per bounded 5-image batch, and transcribes visible sections with Gemini image understanding without persisting images.
- **Job requirements & reproducible scoring (`POST /api/ai/profile-job`, `src/lib/profile-score.ts`, `src/lib/profile-job.ts`):** Extracts up to 12 job criteria with exact contiguous quotes (supporting alternative groups such as `React or Vue` and ignoring negations/`learning X`), evaluates visible profile coverage separately from saved-resume suggestions, and computes the versioned 20-check (0–100) **Resumix profile score**.
- **Grounded coaching & user control (`POST /api/ai/profile-review`):** Uses dedicated server-owned profile system instructions, enforces exact full-section equality and contiguous source-quote resolution (**View source**), rejects unsupported claims and placeholders, and lets users **Apply**, **Edit**, **Skip**, **Undo**, **Change target job**, and **Copy section** (with manual fallback).

## Feedback, scoring and deletion

Set optional credentials in the ignored local environment file and restart the app. Signed-in users can send three reports per minute. Only the selected topic and comment are emailed. No resume or account details are attached automatically.

The scan shows preliminary text checks while the model reviews the resume. The report explains the weighted rule score and any AI contribution. Provider errors leave the rules available. The backup can take over before the first visible token. A cancelled or partially delivered stream is never replayed.

Hub settings require a typed confirmation and a recent Clerk verification for account deletion. The app removes the user's private scan archive, database records and Clerk identity in that order. Keep storage configured if it has ever held scans. There is no cross-service transaction, so failed deletions may require a retry. Deleting a single resume disables its link and leaves separate uploads alone. Deleting the master promotes the most recently updated remaining resume.

## Scripts, Tests & Eval Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js 16 Turbopack dev server. |
| `npm run build` | Compile & type-check production bundle (`.next`). |
| `npm run start` | Serve the compiled production build locally. |
| `npm run lint` | Run ESLint 9 flat config across `src/`, `evals/`, and `e2e/`. |
| `npx tsc --noEmit` | Strict TypeScript type-check. |
| `npx prisma validate` | Validate `prisma/schema.prisma`. |
| `npm test -- --ci` | Run Jest and React Testing Library suites offline. |
| `npm run test:e2e` | Run isolated Playwright Chromium flows (incl. `@axe-core/playwright` & SEO). |
| `npm run eval:mock` | Offline deterministic CI check for the 10 Phase 4 ATS/injection eval cases. |
| `npm run eval` | Live Gemini API run for Phase 4 evals (writes `evals/results/latest.md`). |
| `npm run eval:5b:mock` | Offline deterministic CI check for the 15 Phase 5B Quantify-It & Copilot eval cases. |
| `npm run eval:5b` | Live Gemini API run for Phase 5B evals (writes `evals/results/phase5b-latest.md`). |
| `npm run audit:xray` | Render all 20 templates to vector PDFs and regenerate `docs/ATS_XRAY_AUDIT.md`. |

---

## Known Limits

- **Local Lighthouse Best Practices (`77`):** On `localhost` / `127.0.0.1`, Clerk's development instance sets one third-party cookie (`_cfuvid` on `*.clerk.accounts.dev`), triggering `-23` points across `third-party-cookies` and DevTools `inspector-issues`. Binding a first-party Clerk custom Frontend API domain in production resolves this ([docs/DEPLOY.md](docs/DEPLOY.md)).
- **Rate limits** use Upstash when configured. The fallback uses per-process counters and Prisma usage logs.
- **Two-Column PDFs vs. Linear Extractors:** As measured in [docs/ATS_XRAY_AUDIT.md](docs/ATS_XRAY_AUDIT.md), two-column and sidebar templates naturally trigger a column jump in raw plain-text extractors. Only the 5 verified linear single-column presets display the `ATS-safe` gallery badge.
- **Preview Pricing:** `/pricing` is labeled `"Preview: billing not enabled"`; Stripe/payment processing is intentionally out of scope.
- **Dependencies** use scoped overrides for Prisma and Jest dependencies. Run `npm audit` and the test suite whenever updating those pins.

---

## Documentation Index

- [docs/ANALYSIS.md](docs/ANALYSIS.md) — Complete `F-01` → `F-25` audit resolution table & phase-by-phase engineering log.
- [docs/BASELINE.md](docs/BASELINE.md) — Real Phase 0 vs. Phase 6 Lighthouse, First Load JS, and `npm audit` measurements.
- [docs/DESIGN_PLAN.md](docs/DESIGN_PLAN.md) — Editorial Typesetting Studio token & motion architecture.
- [docs/ATS_XRAY_AUDIT.md](docs/ATS_XRAY_AUDIT.md) — Measured 20-template PDF text-extraction report.
- [docs/DEPLOY.md](docs/DEPLOY.md) — Production Vercel + Clerk + Supabase + Upstash launch checklist.
- [docs/RESUME_BULLETS.md](docs/RESUME_BULLETS.md) — Evidence-backed resume bullets and 30-second pitch.
- [docs/BACKLOG.md](docs/BACKLOG.md) — Intentionally deferred stretch items.

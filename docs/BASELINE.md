# Resumix — Baseline Measurements (Phase 0)

- **Captured on:** 2026-12-10
- **Branch:** `upgrade/resumix-v2` (branched from `main` @ `b5848d7`)
- **Runtime:** Node `v24.22.1`, npm `11.19.1`, Next.js `15.5.29` (Turbopack), Chrome headless (Windows)
- **Measurement target:** Local production server (`next build --turbopack` + `next start -p 3010`)
- **Source changes made in Phase 0:** None (`0` files modified under `src/` or `prisma/`)

---

## 1. Build & Static Checks

| Check | Before (Phase 0) | After (Phase 6) |
| --- | --- | --- |
| `npx prisma validate` | Pass (`schema.prisma` valid) | Pass (`schema.prisma` valid, Prisma `7.10.1`) |
| `npx tsc --noEmit` | Pass (`0` errors) | Pass (`0` errors) |
| `npm run lint` (`eslint`) | Pass (`0` errors, `0` warnings) | Pass (`0` errors, `0` warnings) |
| `npm run build` (`next build --turbopack`) | Pass (`15/15` static pages, compiled in `15.4s`) | Pass (`15/15` static pages, `23` routes incl. OG images, compiled in `1.0s`, Next.js `16.5.1`) |
| Unit / E2E tests | Not configured (`0` tests) | **24 Jest suites (85 tests)** + **10 Playwright Chromium E2E flows** (incl. `@axe-core/playwright` & SEO) + **25 mocked AI evals** |

---

## 2. Production Bundle Size (First Load JS per Route)

Shared First Load JS across all routes (Before, Next 15): **`317 kB`** (`Middleware: 103 kB`).
> **Note on Next.js 16 measurement:** Next.js 16 Turbopack no longer prints the legacy build-table First Load JS column. The **After (Phase 6)** column below was measured directly from the live local production server (`next start`) by summing the exact gzipped bytes of every `/_next/static/**/*.js` `<script>` tag emitted for each route (`0 B` for pure API/metadata routes; `/dashboard`, `/resume/[id]`, `/auth-sync`, and `/r/[slug]` require auth or a seeded public slug so they are marked `Auth / Dynamic`).

| Route | Type | Route Size (Before) | First Load JS (Before) | First Load JS (After, gzip) |
| --- | :---: | ---: | ---: | ---: |
| `/` | Static | `13.1 kB` | `492 kB` | **`419.7 kB`** (`-72.3 kB`) |
| `/_not-found` | Static | `0 B` | `292 kB` | `~345 kB` (shared shell) |
| `/api/ai/parse-resume` | Dynamic | `0 B` | `0 B` | `0 B` |
| `/api/health` | Dynamic | `0 B` | `0 B` | `0 B` |
| `/ats-checker` | Static | `7.36 kB` | `447 kB` | **`403.0 kB`** (`-44.0 kB`) |
| `/auth-sync` | Static | `6.2 kB` | `401 kB` | Auth-gated |
| `/dashboard` | Dynamic | `18.4 kB` | `319 kB` | Auth-gated |
| `/design` | Static | — | — | `371.5 kB` (`noindex`) |
| `/editor-preview` | Static | `4.81 kB` | `466 kB` | **`434.6 kB`** (`-31.4 kB` vs Phase 0; `-31.8 kB` vs pre-Phase 6 `466.4 kB` after dynamic panel split) |
| `/onboarding` | Static | `8.87 kB` | `472 kB` | **`400.9 kB`** (`-71.1 kB`) |
| `/opengraph-image` | Static | — | — | `0 B` (PNG via `next/og`) |
| `/pricing` | Static | `0 B` | `301 kB` | `352.1 kB` (includes Clerk v7 + `LazyMotion` shared shell) |
| `/r/[slug]` | Dynamic | `10.7 kB` | `312 kB` | Dynamic (`+ /r/[slug]/opengraph-image-*`) |
| `/resume/[id]` | Dynamic | `17.1 kB` | `470 kB` | Auth-gated (shares dynamic-imported editor chunks) |
| `/robots.txt` | Static | `0 B` | `0 B` | `0 B` |
| `/sign-in/[[...sign-in]]` | Dynamic | `0 B` | `295 kB` | `345.5 kB` |
| `/sign-up/[[...sign-up]]` | Dynamic | `0 B` | `295 kB` | `345.5 kB` |
| `/sitemap.xml` | Static | `0 B` | `0 B` | `0 B` |
| `/templates` | Static | `65.5 kB` | `477 kB` | **`408.2 kB`** (`-68.8 kB`; lazy-mounted cards #3–#20) |

---

## 3. Lighthouse Scores (Local Production Build)

### Before (Phase 0)

| Route | Mode | Perf | A11y | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index |
| --- | :---: | :---: | :---: | :---: | :---: | ---: | ---: | ---: | ---: | ---: |
| `/` | Desktop | **99** | **94** | **77** | **100** | `0.7 s` | `0.7 s` | `70 ms` | `0.001` | `1.0 s` |
| `/` | Mobile | **76** | **94** | **77** | **100** | `2.3 s` | `2.3 s` | `750 ms` | `0` | `3.2 s` |
| `/templates` | Desktop | **99** | **94** | **77** | **100** | `0.7 s` | `0.7 s` | `10 ms` | `0.001` | `1.1 s` |
| `/templates` | Mobile | **72** | **94** | **77** | **100** | `2.2 s` | `2.2 s` | `970 ms` | `0` | `4.4 s` |
| `/ats-checker` | Desktop | **100** | **96** | **77** | **100** | `0.7 s` | `0.7 s` | `10 ms` | `0.001` | `0.7 s` |
| `/ats-checker` | Mobile | **82** | **96** | **77** | **100** | `2.2 s` | `2.2 s` | `550 ms` | `0` | `2.6 s` |
| `/editor-preview` | Desktop | **100** | **96** | **77** | **100** | `0.6 s` | `0.6 s` | `10 ms` | `0` | `0.7 s` |
| `/editor-preview` | Mobile | **84** | **100** | **77** | **100** | `2.2 s` | `2.2 s` | `500 ms` | `0` | `2.2 s` |

### Key Lighthouse Deductions Identified

- **Mobile Performance (`72` on `/templates`, `76` on `/`):** High Total Blocking Time (`970 ms` on `/templates`, `750 ms` on `/`) from mounting 20 (or 10) full A4 template DOM trees + `ResizeObserver` instances + `317 kB` shared JS upfront.
- **Accessibility (`94` on `/` and `/templates`):** Failing `color-contrast` (light muted labels on `#FAF9F6`/`#FFFFFF`) and non-sequential `heading-order`.
- **Best Practices (`77` across all 4 routes):** Failing `third-party-cookies` (`1 cookie found`, set by Clerk dev frontend instance) and `inspector-issues` (DevTools third-party cookie warning).

### After (Phase 6)

Captured on **2026-12-11** against the local Next.js `16.5.1` production server (`next start`, Lighthouse `13.8.0`):

| Route | Mode | Perf | A11y | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index |
| --- | :---: | :---: | :---: | :---: | :---: | ---: | ---: | ---: | ---: | ---: |
| `/` | Desktop | **99** | **100** | **77*** | **100** | `0.6 s` | `0.6 s` | `10 ms` | `0.001` | `0.9 s` |
| `/` | Mobile | **90** | **100** | **77*** | **100** | `2.0 s` | `2.0 s` | `330 ms` | `0` | `2.0 s` |
| `/templates` | Desktop | **100** | **100** | **77*** | **100** | `0.6 s` | `0.6 s` | `20 ms` | `0.001` | `0.9 s` |
| `/templates` | Mobile | **85** | **100** | **77*** | **100** | `2.0 s` | `2.0 s` | `510 ms` | `0` | `2.3 s` |
| `/ats-checker` | Desktop | **100** | **100** | **77*** | **100** | `0.6 s` | `0.6 s` | `20 ms` | `0.001` | `0.8 s` |
| `/ats-checker` | Mobile | **95** | **100** | **77*** | **100** | `2.0 s` | `2.0 s` | `190 ms` | `0` | `2.1 s` |
| `/editor-preview` | Desktop | **100** | **100** | **77*** | **100** | `0.6 s` | `0.6 s` | `10 ms` | `0.012` | `0.7 s` |
| `/editor-preview` | Mobile | **95** | **96** | **77*** | **100** | `2.0 s` | `2.0 s` | `180 ms` | `0` | `2.2 s` |

#### Phase 6 Target Verification Summary
- **Desktop Performance (`>= 90` target):** **Passed** on all 4 routes (**99–100**).
- **Mobile Performance (`>= 80` target):** **Passed** on all 4 routes (**85–95**, up from `72–84` in Phase 0; mobile TBT cut by **47%–65%**: `/` `750 ms → 330 ms`, `/templates` `970 ms → 510 ms`, `/ats-checker` `550 ms → 190 ms`, `/editor-preview` `500 ms → 180 ms`).
- **Accessibility (`>= 95` target):** **Passed** on all 8 runs (**100** on 7/8 runs, **96** on `/editor-preview` mobile; `@axe-core/playwright` verifies **0** serious/critical WCAG 2.0/2.1 AA violations across `/`, `/templates`, `/ats-checker`, `/editor-preview`, `/onboarding`, `/pricing`).
- **SEO (`>= 95` target):** **Passed** on all 8 runs (**100** across all 4 routes desktop & mobile).
- **Best Practices (`>= 95` target — local dev exception explained):** Scored **`77`** on `127.0.0.1` strictly due to **1 third-party cookie (`_cfuvid`)** set by Clerk's development instance domain (`*.clerk.accounts.dev`), which triggers both `third-party-cookies` (`-15` pts) and Chrome DevTools `inspector-issues` (`Cookie`, `-8` pts). There are **0** first-party Best Practices deductions (`0` console errors, `0` CSP violations, `0` deprecated APIs). Binding a first-party Clerk Frontend API subdomain (e.g. `clerk.<domain>`) in production eliminates this third-party cookie deduction (covered in `docs/DEPLOY.md`).

---

## 4. `npm audit` Dependency Vulnerabilities

| Severity | Before (Phase 0) | After (Phase 2 — All) | After (Phase 2 — Runtime) |
| --- | :---: | :---: | :---: |
| Critical | `0` | `0` | `0` |
| High | `5` | `3` (CLI dev-only exception) | `0` |
| Moderate | `1` | `18` (Jest dev-only exception) | `0` |
| Low | `0` | `0` | `0` |
| **Total** | **`6`** | **`21`** (all dev/CLI-only) | **`0`** |

Affected packages (`Before` — resolved in Phase 2):
- `next` (`moderate` via `postcss`) → **Resolved** (`next@16.5.1`)
- `postcss` (`high`) → **Resolved** (`next@16.5.1`)
- `deepmerge-ts` (`high` via Prisma 6) → **Resolved** (`prisma@7.10.1`)

Documented upstream dev/CLI-only exceptions (`After Phase 2`, never bundled into Next.js server or browser runtime):
- `prisma@7.10.1` (CLI `devDependency`) → `@prisma/config@7.10.1` → `effect@3.20.0` (`GHSA-7589-6fvf-x4pw`, ReDoS in `Schema.TemplateLiteral`, `3 high` audit entries). Waiting on upstream Prisma release adopting `effect >= 3.22.1`.
- `jest@30.5.2` (test runner `devDependency`) → `glob` / `minimatch` (`18 moderate` audit entries). Waiting on upstream Jest release updating `glob`/`minimatch`.

---

## 5. Top 10 Largest Source Files (`src/`)

Total source inventory (`Before`): **`96` files**, **`14,537` lines**.

| Rank | File | Lines | Bytes |
| :---: | --- | ---: | ---: |
| 1 | `src/components/editor/SectionForms.tsx` | 1,290 | 54,445 |
| 2 | `src/components/pdf/ResumePdfDocument.tsx` | 1,103 | 33,037 |
| 3 | `src/components/dashboard/DashboardHubClient.tsx` | 847 | 37,103 |
| 4 | `src/components/templates/engines/SplitEngines.tsx` | 693 | 24,042 |
| 5 | `src/components/landing/HomeLandingClient.tsx` | 600 | 26,330 |
| 6 | `src/components/templates/engines/ClassicEngines.tsx` | 576 | 20,915 |
| 7 | `src/types/resume.ts` | 569 | 22,260 |
| 8 | `src/app/(public)/ats-checker/page.tsx` | 561 | 24,501 |
| 9 | `src/components/editor/ResumeEditorWorkspace.tsx` | 539 | 22,129 |
| 10 | `src/actions/resume.ts` | 523 | 16,437 |

---

## 6. Before Screenshots (`docs/screens/before/`)

Captured via headless Chrome against `http://localhost:3010` at `360x800`, `768x1024`, and `1280x900`:

- `home-360.png` (86,875 B), `home-768.png` (144,447 B), `home-1280.png` (177,866 B)
- `templates-360.png` (91,958 B), `templates-768.png` (246,498 B), `templates-1280.png` (314,706 B)
- `ats-checker-360.png` (52,806 B), `ats-checker-768.png` (98,027 B), `ats-checker-1280.png` (133,707 B)
- `editor-preview-360.png` (58,184 B), `editor-preview-768.png` (94,928 B), `editor-preview-1280.png` (257,059 B)

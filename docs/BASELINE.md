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
| `npx prisma validate` | Pass (`schema.prisma` valid) | _Pending_ |
| `npx tsc --noEmit` | Pass (`0` errors) | _Pending_ |
| `npm run lint` (`eslint`) | Pass (`0` errors, `0` warnings) | _Pending_ |
| `npm run build` (`next build --turbopack`) | Pass (`15/15` static pages, compiled in `15.4s`) | _Pending_ |
| Unit / E2E tests | Not configured (`0` tests) | _Pending_ |

---

## 2. Production Bundle Size (First Load JS per Route)

Shared First Load JS across all routes: **`317 kB`** (`Middleware: 103 kB`).

| Route | Type | Route Size (Before) | First Load JS (Before) | First Load JS (After) |
| --- | :---: | ---: | ---: | ---: |
| `/` | Static | `13.1 kB` | `492 kB` | _Pending_ |
| `/_not-found` | Static | `0 B` | `292 kB` | _Pending_ |
| `/api/ai/parse-resume` | Dynamic | `0 B` | `0 B` | _Pending_ |
| `/api/health` | Dynamic | `0 B` | `0 B` | _Pending_ |
| `/ats-checker` | Static | `7.36 kB` | `447 kB` | _Pending_ |
| `/auth-sync` | Static | `6.2 kB` | `401 kB` | _Pending_ |
| `/dashboard` | Dynamic | `18.4 kB` | `319 kB` | _Pending_ |
| `/editor-preview` | Static | `4.81 kB` | `466 kB` | _Pending_ |
| `/onboarding` | Static | `8.87 kB` | `472 kB` | _Pending_ |
| `/pricing` | Static | `0 B` | `301 kB` | _Pending_ |
| `/r/[slug]` | Dynamic | `10.7 kB` | `312 kB` | _Pending_ |
| `/resume/[id]` | Dynamic | `17.1 kB` | `470 kB` | _Pending_ |
| `/robots.txt` | Static | `0 B` | `0 B` | _Pending_ |
| `/sign-in/[[...sign-in]]` | Dynamic | `0 B` | `295 kB` | _Pending_ |
| `/sign-up/[[...sign-up]]` | Dynamic | `0 B` | `295 kB` | _Pending_ |
| `/sitemap.xml` | Static | `0 B` | `0 B` | _Pending_ |
| `/templates` | Static | `65.5 kB` | `477 kB` | _Pending_ |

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

| Route | Mode | Perf | A11y | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index |
| --- | :---: | :---: | :---: | :---: | :---: | ---: | ---: | ---: | ---: | ---: |
| `/` | Desktop | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ |
| `/` | Mobile | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ |
| `/templates` | Desktop | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ |
| `/templates` | Mobile | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ |
| `/ats-checker` | Desktop | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ |
| `/ats-checker` | Mobile | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ |
| `/editor-preview` | Desktop | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ |
| `/editor-preview` | Mobile | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ | _Pending_ |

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

# Resumix — Phase 3 Design System & UI Overhaul Plan (Step 3A)

> **Status:** Draft awaiting approval before Step 3B implementation.
> **Scope:** Design tokens, shared primitives, motion system, full-app screen overhaul, `/design` token showcase, `SectionForms.tsx` & `DashboardHubClient.tsx` modular splits, and audit fixes **F-10, F-11, F-19, F-22, F-25**.
> **Invariant (Rule 6):** The 8 A4 resume template engines and 20 presets keep rendering identical white A4 resumes (`794 × 1123`). Only the application chrome, controls, landing page, and studio panels change.

---

## 1. Visual Direction & Color Palette (6 Named Hex Colors)

### Why Change from Generic Indigo SaaS?
The current Warm Paper (`#FAF9F6`) canvas is genuinely strong for a resume studio because crisp white A4 paper separates naturally from a warm drafting desk. However, the current `#4F46E5` Electric Indigo + `#10B981` Emerald pairing has two concrete problems:
1. `#4F46E5` shimmer buttons read like a default AI-generated Tailwind SaaS template.
2. `#10B981` text on white fails WCAG AA (`2.54:1`), and muted `slate-400` labels fail AA (`2.5:1–4.1:1`), directly causing Lighthouse's `94` Accessibility deduction (**F-25**).

### Refined "Editorial Typesetting Studio" Palette

| Token | Name | Hex | Role | Contrast Check |
| --- | --- | :---: | --- | --- |
| `--color-canvas` | **Archival Paper** | `#F6F4EF` | Warm linen app background; makes pure white A4 sheets feel physical | Base surface |
| `--color-surface` | **Bond Sheet** | `#FFFFFF` | Primary cards, studio panels, form sheets, and the sacred A4 paper | Base elevated surface |
| `--color-ink` | **Carbon Ink** | `#121417` | Primary text, structural hairline anchors, high-authority primary buttons | `16.4:1` on Paper · `18.6:1` on White |
| `--color-ink-muted` | **Graphite Ink** | `#4E5561` | Secondary prose, helper copy, form labels, metadata (replaces `slate-400`) | `6.5:1` on Paper · `7.1:1` on White (AA/AAA) |
| `--color-accent` | **Editorial Cobalt** | `#1E40AF` | Active tabs, focus-visible rings, links, AI studio triggers (`hover #1E3A8A`, tint `#EFF4FF`) | `8.5:1` on White (AAA) |
| `--color-signal` | **ATS Signal Green** | `#047857` | ATS pass badges, ScoreRing high-match arc, accepted diff highlights (tint `#ECFDF5`) | `5.48:1` on White (AA pass) |

Supporting semantic status tokens (never used decoratively):
- **Warning (`--color-warn`):** `#B45309` (Amber Ochre, `5.0:1` on white; tint `#FEF3C7`)
- **Danger (`--color-danger`):** `#BE123C` (Editorial Crimson, `6.1:1` on white; tint `#FFF1F2`)
- **Hairline Border (`--color-hairline`):** `#E4E0D8` (warm paper-tinted border, replacing cold `zinc-200`)

### Dark Mode Strategy
Because `next-themes` and CSS custom properties are already wired across the shell, keeping dark mode is low-cost via a single `.dark` token block (`#0E1013` canvas, `#16191F` surface, `#F4F4F5` ink, `#9AA3B2` muted ink, `#60A5FA` cobalt accent, `#34D399` signal green, `#262B34` hairline border). The A4 resume canvas stays strictly `#FFFFFF` paper inside `.a4-paper-sheet` in both modes.

---

## 2. Typography & Scale

| Role | Typeface | Weight(s) | Justification |
| --- | --- | --- | --- |
| **Display (`--font-display`)** | **Newsreader** (`next/font/google`, Latin, optical size) | `500`, `600` (normal + italic) | Editorial book/press serif engineered specifically for crisp `30px–56px` headlines (`-0.025em` tracking). Immediately distinguishes Resumix from geometric-sans SaaS templates while reinforcing the stationery/typesetting craft metaphor. |
| **UI & Body (`--font-sans`)** | **Plus Jakarta Sans** (existing) | `400`, `500`, `600`, `700` | Already loaded and proven for dense editor forms, buttons, sidebar navigation, and small UI controls where geometric clarity beats serif. |
| **Telemetry & Data (`--font-mono`)** | **JetBrains Mono** (existing) | `400`, `500`, `600` | Strictly for tabular numbers (`tabular-nums`): ATS scores, keyword counts, diff markers, `/r/[slug]` URLs, and timestamps. |
| **A4 Serif Templates (`--font-lora`)** | **Lora** (existing) | Unchanged | Preserved exclusively for A4 serif resume templates so Rule 6 template rendering remains untouched. |

### Type Scale (`@theme`)
- `display-xl`: `clamp(2.25rem, 4vw, 3.375rem)` / `1.06` / `-0.028em` (`Newsreader`, landing `h1`)
- `display-lg`: `clamp(1.75rem, 2.6vw, 2.25rem)` / `1.12` / `-0.022em` (`Newsreader`, page `h1` & major `h2`)
- `heading-md`: `1.125rem` (`18px`) / `1.35` / `-0.015em` (`Plus Jakarta Sans` 600, card/panel titles)
- `body-md`: `0.9375rem` (`15px`) / `1.6` (`Plus Jakarta Sans` 400)
- `body-sm`: `0.8125rem` (`13px`) / `1.5` (`Plus Jakarta Sans` 400/500, form controls & helper text)
- `meta-mono`: `0.75rem` (`12px`) / `1.4` (`JetBrains Mono` 500, tabular scores & counts)

Heading hierarchy across every route will strictly follow `h1 → h2 → h3` with zero skipped levels (**F-25**).

---

## 3. Elevation & Radius Scales (`@theme`)

### 5-Level Warm-Ink Elevation Scale (Single Top-Left Key Light, Palette-Tinted `rgba(18, 20, 23, ...)`)
| Level | Token | Layered Shadow | Intended Surface |
| :---: | --- | --- | --- |
| **0** | `--shadow-e0` | `none` (1px `--color-hairline` only) | Hairline-ruled ledgers, recessed dropzones, nested list rows |
| **1** | `--shadow-e1` | `0 1px 1px rgba(18,20,23,0.04), 0 2px 6px -2px rgba(18,20,23,0.05)` | Standard cards, form containers, template grid tiles |
| **2** | `--shadow-e2` | `0 2px 4px rgba(18,20,23,0.05), 0 10px 24px -8px rgba(18,20,23,0.09)` | Interactive hover cards, bento anchor panels, active studio workspace |
| **3** | `--shadow-e3` | `0 4px 10px rgba(18,20,23,0.07), 0 18px 36px -10px rgba(18,20,23,0.13)` | Popovers, dropdowns, floating preview toolbar, toasts |
| **4** | `--shadow-e4` | `0 8px 18px rgba(18,20,23,0.08), 0 28px 64px -16px rgba(18,20,23,0.18)` | Hero A4 paper specimen, modal dialogs, preview sheets |

### Hierarchical Radius Scale (Distinct by Functional Role)
- `--radius-xs: 4px` — inline badges, keyword tags, diff chips
- `--radius-sm: 6px` — inputs, textareas, compact icon buttons
- `--radius-md: 8px` — primary/secondary buttons, tab triggers, segmented controls
- `--radius-lg: 12px` — cards, editor panels, template frames
- `--radius-xl: 16px` — dialogs, sheets, hero workbench stage

---

## 4. Landing Page Layout & ONE Memorable Moment

### The One Memorable Moment: "The Live Typesetting & Impact Workbench"
Instead of a static hero screenshot or fake `94/100` marketing badge, the landing hero IS the live product at work:
- **Left (`5 cols`):** Editorial `Newsreader` headline (*"Build a resume that reads sharp to humans and parsers alike."*), concise 2-line explanation, solid `Carbon Ink` primary button (`Start building — free`) + hairline-bordered secondary button (`Scan an existing PDF`), and a tactile **Workbench Control Strip**:
  1. **3 live template switches** (`Minimalist Timeline`, `Classic ATS`, `Executive Sidebar`) + **4 ink swatches**.
  2. **1-click interactive demo rewrite (`Rewrite weak bullet` / `Show original`):** Clearly labeled *"Interactive sample preview"* (never misrepresenting a real user score!). Clicking it rewrites a concrete weak bullet on the sample engineer resume (`"Worked on checkout APIs and helped deploy updates."` → `"Architected edge-cached checkout endpoints, cutting p95 latency 38% across 1.2M weekly requests."`) **directly inside the live A4 paper**, flashing an emerald highlight on that bullet while the docked **`ScoreRing`** smoothly climbs from `64` to `89` with real keyword coverage updating (`4/6` → `6/6` sample JD terms).
- **Right (`7 cols`):** The live white A4 resume specimen resting at `--shadow-e4` on a subtle warm desk frame, with the docked telemetry bar (`Template`, `Ink`, `Sample ScoreRing`, `Demo Rewrite`). Switching templates uses a clean crossfade/layout transition; every control is keyboard-focusable and respects `prefers-reduced-motion`.

### Full Landing Page Rhythm (5 Distinct Bands — No Repetitive Card Rows)
1. **Band 1 — Hero Workbench** (asymmetric 5/7 split described above).
2. **Band 2 — Architectural Capabilities Ledger:** Full-width hairline-ruled 4-column strip (`1px` vertical dividers, zero card boxes): *20 A4 templates*, *Selectable vector PDF*, *Zero-login guest sandbox*, *Gemini 2.5 Flash JD matching*.
3. **Band 3 — Asymmetric Editorial Bento (replaces the 3 identical alternating feature blocks):**
   - *Row A (`7 cols` white Bond Sheet `--shadow-e2` + `5 cols` inverted **Carbon Ink `#121417`** panel):*
     - Left: **Tailor to any job description** — real before/after diff preview + clickable missing keyword tags.
     - Right (dark Carbon Ink contrast anchor): **Export vector PDF or share `/r/your-name`** — shows selectable PDF typography + clean public share toggle.
   - *Row B (`12 cols` hairline-ruled paper strip `--shadow-e0`):* **Start from your existing PDF** — clean upload preview on left, 3-metric diagnostic bars + `Try free ATS checker →` on right.
4. **Band 4 — Live Template Specimen Shelf:** Underline-tab category switcher (Framer Motion `layoutId` cobalt ink rule) + 4-column showcase of 8 live A4 templates rendered as real keyboard-accessible `<button>` cards + `Browse all 20 templates →`.
5. **Band 5 — Quiet Editorial Closing CTA + Grounded Footer:** Hairline-divided final invite (`Open guest editor` / `Browse templates`) flowing cleanly into the existing Footer (upgraded to new tokens, sentence-case headings, and Ajay Singh Rawat attribution).

---

## 5. Anti-Generic AI Design Self-Audit

| Generic AI Anti-Pattern | What Exists Today | Change in This Plan |
| --- | --- | --- |
| Identical rounded cards with the same grey shadow | 3 identical `AlternatingFeatureBlock` sections + uniform `rounded-2xl` white boxes everywhere | Replace with asymmetric bento (including 1 inverted Carbon Ink panel), hairline-ruled ledgers (`e0`), and 5-level warm-tinted elevation (`e0–e4`). |
| ALL-CAPS tracked eyebrow labels over every heading | `20 RECRUITER-APPROVED TEMPLATES`, `FREE AI ATS RESUME CHECKER`, `BUILT INTO EVERY WORKSPACE`, footer `uppercase` headings | Remove ALL-CAPS eyebrow pills; rely on `Newsreader` display typography and sentence-case labels. |
| Gradient washes & shimmer sweeps on every CTA | `ShimmerButton` animated gradient sweep across all primary buttons | Replace standard CTAs with solid `Carbon Ink` (`#121417`) and `Editorial Cobalt` (`#1E40AF`) buttons using crisp tactile press physics. Keep subtle motion for meaningful state changes only. |
| Fade-up (`y: 8, opacity: 0`) on every scroll section | `<FadeIn>` wraps every section with `inView={false}` | Remove scroll fade-up wrappers entirely. Keep ONE ~350ms hero entrance plus action-triggered transitions only. |
| Weak contrast muted labels (`slate-400`, `#10B981` text) | Fails WCAG AA on white/warm paper (`F-25`) | Enforce `Graphite Ink` (`#4E5561`, `6.5:1+`) and `ATS Signal Green` (`#047857`, `5.48:1`). |

---

## 6. Motion System (`src/lib/motion.ts`)

- Wrap app root in Framer Motion `<LazyMotion features={domAnimation} strict>` inside `MotionProvider.tsx` (`reducedMotion="user"`).
- Centralize all physics in **`src/lib/motion.ts`**:
  - `MOTION_SPRINGS.snappy` (`stiffness: 420, damping: 32, mass: 0.8`) — tab underline (`layoutId`), button press, popover settle
  - `MOTION_SPRINGS.gentle` (`stiffness: 260, damping: 28, mass: 0.9`) — dialog/sheet entrance, ScoreRing arc & count-up
  - `MOTION_EASE.editorial` (`[0.22, 1, 0.36, 1]`) — hero sequence & template swap crossfade
- **Allowed motion only:** `transform` and `opacity` (zero layout-thrashing width/height animations except GPU-composited `layoutId` ink underline).
- **Reduced motion:** Every component honors `prefers-reduced-motion` (including CSS animations via `@media (prefers-reduced-motion: reduce)` in `globals.css`). *Audit re-check (`F-19`): `animate-ping` in `Footer.tsx` was already removed in Phase 1 (0 occurrences remain in `src/`).*

---

## 7. Shared Primitives & Modular Refactor Plan (Step 3B)

### Rebuilt / Standardized Primitives (`src/components/ui/` & `src/components/shared/`)
Every primitive explicitly defines **hover, active/press, focus-visible ring (`Editorial Cobalt`), disabled, loading, and error** states:
1. `Button` (`primary` Carbon Ink, `accent` Editorial Cobalt, `secondary` warm paper, `outline`, `ghost`, `destructive`, `loading` spinner prop)
2. `Card` (`elevation="0" | "1" | "2"`, interactive variant, header/body/footer slots)
3. `Input` & `Textarea` (built-in `label`, `hint`, `error`, `useId()` auto-linked `htmlFor`/`id`, `aria-invalid`, `aria-describedby` — fixes **F-11** structurally)
4. `Select` (Radix/native accessible select with matching `label`/`error`/`htmlFor` contract)
5. `Dialog` & `Sheet` (tokenized `--shadow-e4`, `--radius-xl`, clean keyboard focus trap)
6. `Tabs` (Radix Tabs with Framer Motion `layoutId` cobalt ink indicator)
7. `Badge` (`neutral`, `accent`, `pass`, `warn`, `danger` — AA-compliant contrast in every tone)
8. `Tooltip` & `Toast` (`sonner` styled to `--color-surface` / `--shadow-e3`)
9. `Skeleton` (warm paper-tinted shimmer respecting `prefers-reduced-motion`)
10. `EmptyState` (icon, sentence-case heading, plain guidance, primary CTA)
11. `ScoreRing` (replaces/upgrades `CircularScore` with `score: number | null` honest `"Not scored yet"` state, AA-compliant `#047857` / `#B45309` / `#BE123C` arcs, spring count-up)

### Component Modularization (`F-22`)
- Split **`src/components/editor/SectionForms.tsx`** (`1,342` lines) into:
  - `src/components/editor/sections/ProfileForm.tsx`
  - `src/components/editor/sections/SummaryForm.tsx`
  - `src/components/editor/sections/ExperienceForm.tsx`
  - `src/components/editor/sections/ProjectsForm.tsx`
  - `src/components/editor/sections/SkillsForm.tsx`
  - `src/components/editor/sections/EducationForm.tsx`
  - Thin `src/components/editor/SectionForms.tsx` dispatcher
- Extract dialogs out of **`src/components/dashboard/DashboardHubClient.tsx`** (`907` lines) into:
  - `src/components/dashboard/TailorVariantDialog.tsx`
  - `src/components/dashboard/CoverLetterDialog.tsx`
  - `src/components/dashboard/DeleteResumeDialog.tsx`

### Screen Overhaul Order (Step 3B)
1. Tokens (`globals.css`, `layout.tsx` fonts) + Motion (`src/lib/motion.ts`, `MotionProvider.tsx`) + Shared Primitives + noindex **`/design`** showcase page (`robots: { index: false, follow: false }`).
2. Landing page (`/`) + Navbar & Footer.
3. Templates gallery (`/templates` — real semantic `<button>` cards, fixes **F-10**).
4. 3-panel AI Editor (`/editor-preview` & `/resume/[id]` + split `SectionForms`).
5. Dashboard Hub (`/dashboard` + extracted dialogs).
6. Onboarding (`/onboarding`), ATS Checker (`/ats-checker`), Pricing (`/pricing`), Sign-In/Sign-Up shells, and `not-found.tsx` / `error.tsx` / `loading.tsx` states.
7. Capture after-screenshots (`360px`, `768px`, `1280px`) into `docs/screens/after-phase3/` and run full verification (`prisma validate`, `tsc`, `lint`, Jest, `build`, Playwright E2E, keyboard walkthrough).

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

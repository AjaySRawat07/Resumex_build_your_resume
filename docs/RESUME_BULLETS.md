# Resumix — Truthful Resume Bullets & 30-Second Pitch

Every claim and metric below is backed directly by code, tests, eval reports, or Lighthouse runs in this repository.

---

## 4 Evidence-Backed Resume Bullets

- **Architected a full-stack AI resume studio and ATS analyzer (`Resumix`) with Next.js 16, React 19, TypeScript, Prisma 7, Supabase PostgreSQL, and Clerk**, pairing a zero-login `localStorage` Zustand sandbox (`/auth-sync` cloud migration) with **20 A4 templates driven by 8 composable HTML + `@react-pdf/renderer` layout engines** that keep live previews and selectable vector PDFs in parity.
- **Built a grounded, server-only Gemini Flash AI pipeline** combining a deterministic 7-factor TypeScript ATS scorer (`60/40` hybrid blend), XML-fenced prompts with Zod repair retries, NDJSON token streaming with `AbortController` stop/retry (`POST /api/ai/stream`, `/api/ai/copilot`), and deterministic anti-fabrication checks (**Quantify-It** rejects unverified numbers); validated across **25 live Gemini evaluation cases (`10/10` ATS/injection + `15/15` Quantify-It & Copilot at `976 ms` p50)** and logged to `AiUsageLog` with Upstash Redis / Prisma rate limiting.
- **Engineered browser-side real-PDF inspection tools (`ATS X-Ray` and `Fit to One Page`) using lazy-loaded `pdfjs-dist` (`0` static imports in initial bundles)**, auditing all 20 exported PDFs to gate gallery `ATS-safe` badges strictly on measured linear extraction (**5/20** passed) and tuning layout spacing/margins/font size in `<= 6` real-PDF checks with JD-ranked bullet trim suggestions and 50-step undo/redo.
- **Hardened security, performance, accessibility, and CI/CD**, eliminating **6 → 0** bundled app-runtime dependency vulnerabilities (upgrading to Next.js 16.5 & Prisma 7.10), shipping enforcing HSTS + CSP headers, **85 Jest/RTL unit tests**, and **10 Playwright Chromium E2E flows** (including `@axe-core/playwright` with **0** serious/critical WCAG 2.1 AA violations), while lifting local production Lighthouse mobile performance from **72–84 to 85–95** (cutting mobile TBT by **47%–65%**) and achieving **100** SEO and **99–100** desktop performance.

---

## 30-Second Spoken Pitch (Recruiter / Hiring Manager)

> "I built **Resumix**, an AI resume builder and ATS optimizer in Next.js 16, TypeScript, Prisma/Supabase, and Gemini Flash, designed around two things hiring teams care about: strong UI engineering and production-grade AI reliability.
>
> Anyone can try all 20 A4 templates, switch typography and margins, inspect the real extracted PDF text with **ATS X-Ray**, run **Fit to One Page** against the real exported PDF, and download a selectable vector PDF without even signing up—then sync their draft to the cloud on sign-in.
>
> Under the hood, I avoided black-box prompting: ATS scoring is a deterministic 7-factor TypeScript engine blended 60/40 with Gemini semantic gap analysis, prompts are XML-fenced against injection, **Quantify-It** deterministically blocks invented numbers, and **Resumix Copilot** streams validated edit diffs with full undo. Everything is backed by 85 Jest tests, 10 Playwright E2E and axe-core accessibility flows in GitHub Actions, 25/25 passing live Gemini evals, and mobile Lighthouse scores lifted from the low 70s up to 85–95."

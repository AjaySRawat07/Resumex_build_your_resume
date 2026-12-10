# Resumix

**Resumix** is a production-grade AI Resume Builder, Multi-Job Description Customizer, and ATS PDF Optimizer built with **Next.js 15 (App Router)**, **Supabase PostgreSQL + Prisma**, **Clerk Authentication**, **Google Gemini 2.5 Flash**, and **Tailwind CSS v4**.

Designed around a warm, paper-crisp aesthetic (`#FAF9F6` Warm Paper, `#0F172A` Midnight Slate, `#4F46E5` Electric Indigo, `#10B981` Emerald ATS accents), Resumix lets visitors design and configure an ATS-optimized resume **with zero login required**, then seamlessly migrate their work to a cloud workspace to tailor variants for multiple target jobs.

---

## Key Features

- **Guest-First Sandbox (`/editor-preview`):** Build, customize templates/accent colors, and edit structured sections immediately using a `localStorage`-persisted Zustand store (`resumix_guest_draft`) — then auto-sync seamlessly to Supabase on sign-in via `/auth-sync`.
- **4-Step Guided Onboarding (`/onboarding`):** Interactive funnel capturing career goal, experience level, target role, and optional Job Description to apply optimal section ordering (e.g., Freshers lead with Education & Projects; Career Switchers highlight Skills & Narrative).
- **6 Market-Ready ATS Templates (`/templates`):** Decoupled React template registry featuring *Harvard ATS Classic*, *Silicon Tech 1-Page*, *Modern Minimal*, *Executive Dual-Column*, *Combination Hybrid*, and *Fresher Campus Impact* with live A4 zoom preview and global accent swatches.
- **Free AI ATS PDF Checker (`/ats-checker`):** Drag-and-drop PDF upload (server-verified `<= 5 MB`, `application/pdf`, `%PDF-` magic header bytes) analyzed by **Gemini 2.5 Flash** (`POST /api/ai/parse-resume`) for structured parsing, match scoring, missing keywords, and one-click import into the AI Editor.
- **3-Panel Gemini 2.5 Flash AI Studio (`/resume/[id]`):** Split-screen workspace pairing section editors, a live **Job Description Customizer** (ATS score ring, missing keywords, XYZ bullet rewriter, summary generator, skill suggester), and real-time A4 template preview with debounced Supabase auto-save.
- **ATS-Safe Vector PDF Export (`@react-pdf/renderer`):** Client-side lazy-loaded vector PDF generation tailored to all 6 template layouts for 100% machine-selectable recruiter text (`{FullName}_Resumix.pdf`).
- **Master Resume Hub & Public Recruiter Links (`/dashboard`, `/r/[slug]`):** Manage a Master Resume, toggle public recruiter share links (`/r/[slug]` with dynamic OpenGraph metadata), clone job-tailored child variants, and generate 1-click tailored AI Cover Letters.

---

## Tech Stack & Architecture

- **Framework:** Next.js 15 (App Router, Turbopack, React 19, TypeScript)
- **Database & Storage:** Supabase PostgreSQL + Prisma ORM (`Resume`, `AiUsageLog`) + private Supabase Storage (`resume-uploads`)
- **Authentication:** Clerk (`clerkMiddleware` protecting private routes & server actions with per-user `userId` isolation)
- **AI Engine:** `@google/genai` (`gemini-2.5-flash`) with strict JSON `responseSchema` + Zod output validation
- **Rate Limiting:** **Upstash Redis** (`@upstash/ratelimit`) is **required in production** (multi-instance / serverless deployments) via `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`. Local single-instance dev falls back to Prisma `AiUsageLog` (`25/day` authenticated) and an in-memory IP limiter (`5/hr` guest PDF scans).
- **UI, Motion & PDF:** Tailwind CSS v4, `shadcn/ui`, `framer-motion`, `@react-pdf/renderer`, `lucide-react`, `sonner`

### Project Structure

```text
src/
├── actions/           # "use server" mutations & AI actions (Clerk auth + Zod)
├── app/
│   ├── (auth)/        # Embedded Clerk /sign-in and /sign-up routes
│   ├── (protected)/   # Authenticated /dashboard, /resume/[id], /auth-sync
│   ├── (public)/      # Public /, /onboarding, /templates, /ats-checker, /r/[slug]
│   ├── api/           # /api/health and public rate-limited /api/ai/parse-resume
│   ├── robots.ts      # Search crawler directives
│   └── sitemap.ts     # Public route XML sitemap
├── components/        # Templates registry, AI studio, PDF exporter, Dashboard UI
├── server/            # Strict "server-only" modules (Prisma, Gemini, Supabase, RateLimit)
├── store/             # Client Zustand guest draft store
└── types/             # Shared TypeScript & Zod schemas + realistic persona seeds
```

---

## Local Development Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your credentials:

   ```bash
   cp .env.example .env.local
   ```

3. **Push the Prisma schema to Supabase PostgreSQL:**

   ```bash
   npx prisma db push
   ```

4. **Start the development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Production Hardening & Security

- **Security Headers:** Configured globally in `next.config.ts` (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`).
- **Production Rate Limiting:** Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` before deploying to Vercel/serverless hosting. The in-memory IP fallback is only suitable for single-process local development.
- **Zero Client Key Leakage:** `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, `DIRECT_URL`, and Upstash Redis credentials live strictly in server-only modules (`import "server-only"`).
- **Safe File Ingestion:** Uploaded PDFs are validated on the server for size (`<= 5 MB`), `application/pdf` MIME type, and `%PDF-` magic header bytes before reaching Gemini or storage.

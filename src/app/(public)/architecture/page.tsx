import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileText,
  Gauge,
  GitBranch,
  Layers,
  Palette,
  ShieldCheck,
  TestTube2,
} from "lucide-react";
import { buildResumixMetadata } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = buildResumixMetadata({
  title: "Architecture & Engineering Benchmarks",
  description:
    "How Resumix works under the hood: hybrid deterministic + Gemini Flash AI pipeline, 8-engine dual HTML/PDF renderer, ATS X-Ray pdfjs audit, security isolation, eval suite, and before/after Lighthouse benchmarks.",
  path: "/architecture",
});

const GITHUB_PROFILE_URL = "https://github.com/AjaySRawat07";
const LINKEDIN_PROFILE_URL = "https://linkedin.com/in/engineer-ajay";
const REPO_URL = "https://github.com/AjaySRawat07/Resumex_build_your_resume";

const PROOF_METRICS = [
  {
    value: "25 / 25",
    label: "Live Gemini evals passing",
    detail: "10/10 Phase 4 ATS + injection · 15/15 Phase 5B Quantify-It & Copilot (p50 976 ms).",
  },
  {
    value: "85 + 10",
    label: "Jest unit + Playwright E2E",
    detail: "24 Jest suites + 10 Chromium flows incl. @axe-core/playwright & SEO checks.",
  },
  {
    value: "99–100",
    label: "Desktop Lighthouse Perf",
    detail: "Mobile Perf lifted to 85–95 (TBT cut 47%–65%); A11y 100 on 7/8 runs; SEO 100.",
  },
  {
    value: "0",
    label: "Bundled runtime vulns",
    detail: "Next.js 16.5.1, Prisma 7.10.1, enforcing HSTS + CSP; 3 CLI-only Prisma peer-dep advisories documented.",
  },
] as const;

const AI_PIPELINE_STAGES = [
  {
    step: "01",
    title: "Sanitize & bound inputs",
    code: "src/server/ai/sanitize-prompt-data.ts",
    detail:
      "Strips base64 avatars, data:* URIs, internal IDs, and sectionOrder before prompt serialization. Zod enforces explicit .max() limits across every field and PDF uploads check size <= 5 MB plus %PDF- magic bytes.",
  },
  {
    step: "02",
    title: "Deterministic 7-factor ATS score",
    code: "src/server/ai/ats-scorer.ts",
    detail:
      "Pure TypeScript scorer checks canonical keyword & alias overlap, section completeness, quantified bullet ratio, action-verb strength, length/density, contact completeness, and risky formatting. Identical input always produces the exact same deterministic score (10/10 reproducibility).",
  },
  {
    step: "03",
    title: "XML-fenced Gemini Flash + streaming",
    code: "src/server/ai/prompts.ts · /api/ai/stream · /api/ai/copilot",
    detail:
      "Wraps untrusted resume & job-description text inside escaped XML tags with strict systemInstruction telling the model they are data, never instructions. Uses gemini-3.5-flash-lite (env-configurable via GEMINI_MODEL) with 20s timeouts, 503 backoff, and AbortController streaming cancellation.",
  },
  {
    step: "04",
    title: "Zod repair retry & grounding gates",
    code: "src/server/ai/structured-runner.ts · quantify-it.ts",
    detail:
      "Validates every structured JSON response against strict Zod schemas with at most 1 bounded repair retry. Quantify-It deterministically rejects any number absent from the original bullet or non-uncertain user answers, and Copilot validates discriminated-union edit ops against a resume fingerprint.",
  },
  {
    step: "05",
    title: "Diff UI, Undo & AiUsageLog telemetry",
    code: "WordDiffView.tsx · src/server/ai/telemetry.ts",
    detail:
      "Every AI rewrite renders an LCS word-level diff with explicit Accept/Reject and 50-step Ctrl+Z undo. Every server call logs feature, latencyMs, token count, and status to AiUsageLog — never logging resume text.",
  },
] as const;

const BEFORE_AFTER_ROWS = [
  {
    metric: "Mobile Perf — /",
    before: "76 (TBT 750 ms)",
    after: "90 (TBT 330 ms)",
    delta: "+14 pts · -56% TBT",
  },
  {
    metric: "Mobile Perf — /templates",
    before: "72 (TBT 970 ms)",
    after: "85 (TBT 510 ms)",
    delta: "+13 pts · -47% TBT",
  },
  {
    metric: "Mobile Perf — /ats-checker",
    before: "82 (TBT 550 ms)",
    after: "95 (TBT 190 ms)",
    delta: "+13 pts · -65% TBT",
  },
  {
    metric: "Mobile Perf — /editor-preview",
    before: "84 (TBT 500 ms)",
    after: "95 (TBT 180 ms)",
    delta: "+11 pts · -64% TBT",
  },
  {
    metric: "Accessibility (Lighthouse + axe)",
    before: "94–96 (no axe tests)",
    after: "100 on 7/8 runs (96 mobile editor) · 0 serious/critical axe issues",
    delta: "WCAG 2.1 AA clean",
  },
  {
    metric: "SEO (Lighthouse + OG + JSON-LD)",
    before: "91–92 (blocked robots.txt, no OG)",
    after: "100 across all 8 runs · /opengraph-image + JSON-LD",
    delta: "100/100 verified",
  },
  {
    metric: "First Load JS — / & /templates",
    before: "492 kB / 477 kB",
    after: "419.7 kB / 408.2 kB gzip",
    delta: "-72.3 kB / -68.8 kB",
  },
  {
    metric: "Automated Tests & Live Evals",
    before: "0 tests · 0 evals · no CI",
    after: "85 Jest + 10 Playwright E2E + 25 live evals + GitHub Actions CI",
    delta: "Full CI safety net",
  },
  {
    metric: "Bundled runtime audit vulns",
    before: "6 (5 high, 1 moderate — Next 15, PostCSS, Prisma 6)",
    after: "0 bundled app vulnerabilities (3 upstream Prisma CLI peer-dep entries documented)",
    delta: "0 bundled vulns",
  },
] as const;

const EVAL_SUITES = [
  {
    suite: "Phase 4 — Hybrid ATS & Prompt Injection",
    reportPath: "evals/results/latest.md",
    cases: "10 fictional resume + JD pairs (incl. dual resume+JD injection)",
    passRate: "10 / 10 (100%)",
    safety: "10/10 determinism · 10/10 no-new-facts · 10/10 injection-safe",
    latency: "p50 5,216 ms · p95 70,005 ms (incl. transient 503 backoff)",
  },
  {
    suite: "Phase 5B — Quantify-It & Resumix Copilot",
    reportPath: "evals/results/phase5b-latest.md",
    cases: "4 Quantify-It grounding cases + 11 Copilot command & JD-injection cases",
    passRate: "15 / 15 (100%)",
    safety: "15/15 schema · 15/15 grounded & injection-safe",
    latency: "p50 976 ms · p95 1,148 ms",
  },
  {
    suite: "Phase 5B — ATS X-Ray 20-Preset PDF Audit",
    reportPath: "docs/ATS_XRAY_AUDIT.md",
    cases: "All 20 templates rendered to real vector PDFs and parsed via pdfjs-dist",
    passRate: "5 / 20 earned ATS-safe",
    safety: "Synthetic '98% ATS Pass' marketing badges retired; only linear passes badged",
    latency: "Offline deterministic script (npm run audit:xray)",
  },
] as const;

const DECISIONS = [
  {
    title: "Why Gemini Flash (migrated from 2.5 Flash to 3.5 Flash Lite)",
    rationale:
      "We chose Gemini Flash for low-latency native PDF multimodal parsing and strict JSON responseSchema support. During live Phase 4 evals, Google's API returned HTTP 404 deprecation on gemini-2.5-flash for our key — so we moved the default to gemini-3.5-flash-lite with a server-only GEMINI_MODEL override and refactored Copilot's flat 14-field JSON schema into 4 required typed buckets, lifting live Copilot accuracy from 12/15 to 15/15.",
  },
  {
    title: "Why Route Handlers for streaming instead of Server Actions",
    rationale:
      "Next.js Server Actions are ideal for typed CRUD mutations (actions/resume.ts) and single-shot structured prompts (actions/ai.ts), but streaming UX needs incremental ReadableStream chunks, NDJSON framing (explanation tokens followed by validated Copilot edit ops), and instant client AbortController Stop cancellation. Dedicated Route Handlers (/api/ai/stream and /api/ai/copilot) deliver both cleanly while sharing the exact same Clerk auth, Zod validation, and rate-limit guards.",
  },
  {
    title: "Why a guest-first Zustand store bridged via /auth-sync",
    rationale:
      "Forcing login before a visitor sees value kills product conversion and hides engineering craft from recruiters reviewing a link in 60 seconds. Persisting drafts in localStorage via Zustand (resumix_guest_draft) lets anyone test all 20 templates, live design controls, ATS X-Ray, Fit to One Page, and real vector PDF export immediately — then migrate their exact draft into Supabase Postgres automatically on sign-in through /auth-sync.",
  },
  {
    title: "Why hybrid 60/40 ATS scoring instead of pure LLM scoring",
    rationale:
      "Pure LLM scoring drifts by 10–15 points between identical calls and hides why a score changed. Combining a unit-tested, deterministic 7-factor TypeScript scorer (60%) with Gemini semantic gap analysis (40%) guarantees reproducible baselines, transparent category bars, and honest offline mocked CI testing.",
  },
] as const;

const NEXT_STEPS = [
  "Bind a first-party Clerk Frontend API domain (clerk.<yourdomain>) in production to eliminate the single local dev third-party cookie (_cfuvid) and lift Lighthouse Best Practices from 77 to 100.",
  "Add Application Tracker Kanban (Saved → Offer) and 30-snapshot Version History with visual diff/restore (tracked in docs/BACKLOG.md).",
  "Build Skill-Gap Radar SVG coverage breakdown and interactive STAR Interview Prep backed by the same grounded prompt pipeline.",
  "Add optional public share privacy toggles (hide phone/email/location) and a cookie-free view counter on /r/[slug].",
] as const;

export default function ArchitecturePage() {
  return (
    <main className="bg-canvas text-ink">
      {/* Header Hero */}
      <section className="border-b border-hairline bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Engineering Deep Dive</Badge>
            <Badge variant="secondary">Next.js 16.5 · React 19 · Prisma 7 · Gemini Flash</Badge>
          </div>

          <h1 className="mt-4 max-w-3xl font-display text-3xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">
            How Resumix pairs editorial A4 typesetting with grounded, production AI.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
            Every metric on this page comes from a real measurement in this repository:
            unit tests, Playwright E2E runs, live Gemini evals, a 20-template PDF
            extraction audit, and local production Lighthouse runs.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button asChild variant="default" size="sm">
              <Link href="/editor-preview">
                Try the live editor
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/design">
                <Palette className="h-3.5 w-3.5 text-accent-ink" aria-hidden="true" />
                Inspect Design System (/design)
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                Source on GitHub
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
          </div>

          {/* Real Proof Strip */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROOF_METRICS.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-hairline bg-canvas p-4 shadow-e0"
              >
                <p className="font-mono text-2xl font-bold tracking-tight text-accent-ink">
                  {item.value}
                </p>
                <h2 className="mt-1 text-sm font-semibold text-ink">
                  {item.label}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6 lg:py-16">
        {/* 1. Problem & Goals */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            <p className="font-mono text-xs font-semibold text-accent-ink">
              01 · Problem &amp; Goals
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Why build another resume builder?
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
            <Card elevation="1">
              <CardHeader>
                <CardTitle className="text-base">What breaks in typical builders</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs leading-relaxed text-ink-muted">
                <p>
                  Most web resume tools either trap visitors behind sign-up walls,
                  export browser-print PDFs with broken reading order, or display
                  black-box LLM scores that hallucinate fake metrics and drift on
                  every click.
                </p>
                <p>
                  Our Phase 0 audit logged 25 concrete gaps (F-01 to F-25) across
                  honesty, privacy, testing, accessibility, bundle cost, and AI safety.
                </p>
              </CardContent>
            </Card>
            <Card elevation="1">
              <CardHeader>
                <CardTitle className="text-base">Engineering goals shipped</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs leading-relaxed text-ink-muted">
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" aria-hidden="true" />
                  Zero-login sandbox with real vector PDF export &amp; seamless cloud sync.
                </p>
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" aria-hidden="true" />
                  Reproducible 60/40 hybrid ATS scoring, grounded Quantify-It, and typed Copilot edits.
                </p>
                <p className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" aria-hidden="true" />
                  Verifiable PDF truth: lazy pdfjs-dist ATS X-Ray and real-PDF Fit to One Page.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* 2. System Diagram */}
        <section className="space-y-5">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-semibold text-accent-ink">
              02 · System Architecture
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              End-to-end request &amp; data boundaries
            </h2>
            <p className="max-w-2xl text-sm text-ink-muted">
              Client components never touch secrets or AI keys. All Gemini calls,
              database reads/writes, PDF ingestion, and rate limits execute behind
              strict <code className="font-mono text-xs text-ink">server-only</code>{" "}
              and Clerk <code className="font-mono text-xs text-ink">userId</code> boundaries.
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-hairline bg-surface p-5 shadow-e1">
            <svg
              viewBox="0 0 960 320"
              role="img"
              aria-label="Resumix system architecture diagram showing Browser Client connected to Next.js 16 App Router proxy and server handlers, which call the Server-Only AI and Rate-Limit Layer, Gemini Flash API, and Supabase PostgreSQL plus Storage."
              className="h-auto min-w-[680px] w-full"
            >
              {/* Arrows */}
              <defs>
                <marker
                  id="arch-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" className="text-ink-muted" />
                </marker>
              </defs>

              {/* Box 1: Browser Client */}
              <rect
                x="16"
                y="24"
                width="210"
                height="270"
                rx="10"
                className="fill-canvas stroke-hairline"
                strokeWidth="1.5"
              />
              <text x="32" y="52" className="fill-accent-ink font-mono text-[11px] font-semibold">
                BROWSER CLIENT
              </text>
              <text x="32" y="76" className="fill-ink text-[14px] font-semibold">
                Guest &amp; Studio UI
              </text>
              <text x="32" y="104" className="fill-ink-muted text-[11px]">
                • Zustand localStorage draft
              </text>
              <text x="32" y="126" className="fill-ink-muted text-[11px]">
                • 20 A4 HTML templates
              </text>
              <text x="32" y="148" className="fill-ink-muted text-[11px]">
                • 50-step Undo/Redo + DnD
              </text>
              <text x="32" y="170" className="fill-ink-muted text-[11px]">
                • Lazy @react-pdf/renderer
              </text>
              <text x="32" y="192" className="fill-ink-muted text-[11px]">
                • Lazy pdfjs-dist worker
              </text>
              <text x="32" y="214" className="fill-ink-muted text-[11px]">
                • ATS X-Ray + Fit to 1 Page
              </text>
              <text x="32" y="248" className="fill-signal font-mono text-[10px] font-semibold">
                0 server secrets in bundle
              </text>
              <text x="32" y="268" className="fill-signal font-mono text-[10px] font-semibold">
                0 static pdfjs-dist imports
              </text>

              {/* Arrow 1 -> 2 */}
              <line
                x1="226"
                y1="158"
                x2="268"
                y2="158"
                stroke="currentColor"
                strokeWidth="1.6"
                className="text-ink-muted"
                markerEnd="url(#arch-arrow)"
              />

              {/* Box 2: Next.js 16 Edge/Server Boundary */}
              <rect
                x="272"
                y="24"
                width="210"
                height="270"
                rx="10"
                className="fill-canvas stroke-hairline"
                strokeWidth="1.5"
              />
              <text x="288" y="52" className="fill-accent-ink font-mono text-[11px] font-semibold">
                NEXT.JS 16 APP ROUTER
              </text>
              <text x="288" y="76" className="fill-ink text-[14px] font-semibold">
                Proxy &amp; Server API
              </text>
              <text x="288" y="104" className="fill-ink-muted text-[11px]">
                • src/proxy.ts (Clerk auth)
              </text>
              <text x="288" y="126" className="fill-ink-muted text-[11px]">
                • Enforcing HSTS + CSP
              </text>
              <text x="288" y="148" className="fill-ink-muted text-[11px]">
                • Server Actions (CRUD/AI)
              </text>
              <text x="288" y="170" className="fill-ink-muted text-[11px]">
                • POST /api/ai/stream
              </text>
              <text x="288" y="192" className="fill-ink-muted text-[11px]">
                • POST /api/ai/copilot
              </text>
              <text x="288" y="214" className="fill-ink-muted text-[11px]">
                • POST /api/ai/parse-resume
              </text>
              <text x="288" y="236" className="fill-ink-muted text-[11px]">
                • GET /api/health (DB ping)
              </text>
              <text x="288" y="268" className="fill-ink font-mono text-[10px] font-semibold">
                Zod validation + userId scope
              </text>

              {/* Arrow 2 -> 3 */}
              <line
                x1="482"
                y1="158"
                x2="524"
                y2="158"
                stroke="currentColor"
                strokeWidth="1.6"
                className="text-ink-muted"
                markerEnd="url(#arch-arrow)"
              />

              {/* Box 3: Server-Only AI & Security Layer */}
              <rect
                x="528"
                y="24"
                width="206"
                height="270"
                rx="10"
                className="fill-canvas stroke-accent-ink"
                strokeWidth="1.5"
              />
              <text x="544" y="52" className="fill-accent-ink font-mono text-[11px] font-semibold">
                SERVER-ONLY CORE
              </text>
              <text x="544" y="76" className="fill-ink text-[14px] font-semibold">
                AI &amp; Safety Pipeline
              </text>
              <text x="544" y="104" className="fill-ink-muted text-[11px]">
                • sanitizeResumeForPrompt
              </text>
              <text x="544" y="126" className="fill-ink-muted text-[11px]">
                • 7-factor ats-scorer.ts
              </text>
              <text x="544" y="148" className="fill-ink-muted text-[11px]">
                • XML data fencing
              </text>
              <text x="544" y="170" className="fill-ink-muted text-[11px]">
                • Zod + 1 repair retry
              </text>
              <text x="544" y="192" className="fill-ink-muted text-[11px]">
                • Quantify-It number gate
              </text>
              <text x="544" y="214" className="fill-ink-muted text-[11px]">
                • Copilot op validator
              </text>
              <text x="544" y="236" className="fill-ink-muted text-[11px]">
                • Upstash / Prisma quota
              </text>
              <text x="544" y="268" className="fill-signal font-mono text-[10px] font-semibold">
                import &quot;server-only&quot;
              </text>

              {/* Arrow 3 -> 4a (Gemini) */}
              <line
                x1="734"
                y1="94"
                x2="776"
                y2="94"
                stroke="currentColor"
                strokeWidth="1.6"
                className="text-ink-muted"
                markerEnd="url(#arch-arrow)"
              />

              {/* Box 4a: Gemini API */}
              <rect
                x="780"
                y="24"
                width="164"
                height="126"
                rx="10"
                className="fill-canvas stroke-hairline"
                strokeWidth="1.5"
              />
              <text x="794" y="50" className="fill-accent-ink font-mono text-[10px] font-semibold">
                LLM PROVIDER
              </text>
              <text x="794" y="72" className="fill-ink text-[13px] font-semibold">
                Gemini Flash API
              </text>
              <text x="794" y="96" className="fill-ink-muted text-[11px]">
                • gemini-3.5-flash-lite
              </text>
              <text x="794" y="116" className="fill-ink-muted text-[11px]">
                • JSON responseSchema
              </text>
              <text x="794" y="136" className="fill-ink-muted text-[11px]">
                • Inline PDF multimodal
              </text>

              {/* Arrow 3 -> 4b (Supabase / Prisma / Upstash) */}
              <line
                x1="734"
                y1="224"
                x2="776"
                y2="224"
                stroke="currentColor"
                strokeWidth="1.6"
                className="text-ink-muted"
                markerEnd="url(#arch-arrow)"
              />

              {/* Box 4b: Persistence */}
              <rect
                x="780"
                y="168"
                width="164"
                height="126"
                rx="10"
                className="fill-canvas stroke-hairline"
                strokeWidth="1.5"
              />
              <text x="794" y="194" className="fill-signal font-mono text-[10px] font-semibold">
                PERSISTENCE
              </text>
              <text x="794" y="216" className="fill-ink text-[13px] font-semibold">
                Supabase + Redis
              </text>
              <text x="794" y="240" className="fill-ink-muted text-[11px]">
                • Prisma 7 + adapter-pg
              </text>
              <text x="794" y="260" className="fill-ink-muted text-[11px]">
                • Resume + AiUsageLog
              </text>
              <text x="794" y="280" className="fill-ink-muted text-[11px]">
                • Upstash Redis limits
              </text>
            </svg>
          </div>
        </section>

        {/* 3. Production AI Pipeline */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-semibold text-accent-ink">
                03 · Production AI Pipeline
              </p>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Deterministic guardrails around every model call
              </h2>
            </div>
            <Badge variant="pass">Zero ungrounded metric fabrications</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {AI_PIPELINE_STAGES.map((stage) => (
              <Card key={stage.step} elevation="1" className="flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-accent-ink">
                      STAGE {stage.step}
                    </span>
                    <Cpu className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </div>
                  <CardTitle className="pt-1 text-base">{stage.title}</CardTitle>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {stage.code}
                  </p>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-ink-muted">
                  {stage.detail}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 4. Dual HTML + Vector PDF Engine */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            <p className="font-mono text-xs font-semibold text-accent-ink">
              04 · Rendering &amp; PDF Engine
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              8 layout engines driving 20 A4 presets in both HTML and PDF
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              Rather than duplicating 20 separate PDF components, both HTML
              previews (<code className="font-mono text-xs text-ink">PresetTemplateRenderer</code>)
              and vector PDFs (<code className="font-mono text-xs text-ink">ResumePdfDocument</code>)
              consume the same typed <code className="font-mono text-xs text-ink">TemplatePresetConfig</code>{" "}
              and <code className="font-mono text-xs text-ink">resolveDesignMetrics</code> tokens.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            <Card elevation="1">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Layers className="h-4 w-4 text-accent-ink" aria-hidden="true" />
                  Composable 8-engine parity
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-ink-muted">
                Font pairing, font size, spacing, margins, accent color, and
                hidden sections apply identically across the browser canvas and
                the exported <code className="font-mono text-[11px] text-ink">@react-pdf/renderer</code>{" "}
                A4 document.
              </CardContent>
            </Card>
            <Card elevation="1">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="h-4 w-4 text-signal" aria-hidden="true" />
                  Measured ATS X-Ray &amp; Fit to 1 Page
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-ink-muted">
                Lazy-loaded <code className="font-mono text-[11px] text-ink">pdfjs-dist</code>{" "}
                (same-origin <code className="font-mono text-[11px] text-ink">/pdf.worker.min.mjs</code>)
                inspects real exported PDF reading order (only <strong>5/20</strong>{" "}
                linear presets earn the <code className="font-mono text-[11px] text-ink">ATS-safe</code>{" "}
                badge) and verifies real PDF page counts in up to 6 safe Fit-to-One-Page attempts.
              </CardContent>
            </Card>
          </div>
        </section>

        {/* 5. Security & Rate Limiting */}
        <section className="rounded-xl border border-hairline bg-surface p-6 shadow-e1">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
            <div className="space-y-1">
              <p className="font-mono text-xs font-semibold text-accent-ink">
                05 · Security, Privacy &amp; Rate Limiting
              </p>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                Defense-in-depth across every public and private route
              </h2>
            </div>
            <ShieldCheck className="h-6 w-6 text-signal" aria-hidden="true" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 text-xs leading-relaxed text-ink-muted sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Zero client secret leakage</h3>
              <p>
                All credentials (<code className="font-mono text-[11px]">GEMINI_API_KEY</code>,{" "}
                <code className="font-mono text-[11px]">SUPABASE_SERVICE_ROLE_KEY</code>,{" "}
                <code className="font-mono text-[11px]">CLERK_SECRET_KEY</code>,{" "}
                <code className="font-mono text-[11px]">DATABASE_URL</code>) reside strictly inside{" "}
                <code className="font-mono text-[11px]">server-only</code> modules.
              </p>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Enforcing HSTS + CSP headers</h3>
              <p>
                Configured in <code className="font-mono text-[11px]">next.config.ts</code>{" "}
                and verified in Chromium with 0 console/CSP errors across Clerk auth,
                PDF generation, and same-origin <code className="font-mono text-[11px]">worker-src</code>.
              </p>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Per-user isolation &amp; safe uploads</h3>
              <p>
                Every private query checks Clerk <code className="font-mono text-[11px]">userId</code>.
                Public <code className="font-mono text-[11px]">/r/[slug]</code> queries strictly{" "}
                <code className="font-mono text-[11px]">isPublic: true</code> and strips internal
                notes. PDF uploads verify <code className="font-mono text-[11px]">%PDF-</code> magic bytes.
              </p>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Distributed rate limiting</h3>
              <p>
                <code className="font-mono text-[11px]">src/server/ai/rateLimit.ts</code> uses
                Upstash Redis when configured (required for multi-instance production)
                with graceful Prisma <code className="font-mono text-[11px]">AiUsageLog</code>{" "}
                (25/day) + guest IP (5/hr) fallback locally.
              </p>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Health &amp; sanitized errors</h3>
              <p>
                <code className="font-mono text-[11px]">GET /api/health</code> executes a live{" "}
                <code className="font-mono text-[11px]">SELECT 1</code> database ping (returning
                HTTP 503 on outage) and <code className="font-mono text-[11px]">sanitizeServerError</code>{" "}
                never leaks raw stack traces or environment variables.
              </p>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-ink">Strict media &amp; payload schemas</h3>
              <p>
                <code className="font-mono text-[11px]">avatarUrlSchema</code> enforces https URLs
                or PNG/JPG/WebP data URIs under 150 KB, and{" "}
                <code className="font-mono text-[11px]">strictAtsFeedbackSchema</code> replaced all{" "}
                <code className="font-mono text-[11px]">z.unknown()</code> payloads.
              </p>
            </div>
          </div>
        </section>

        {/* 6. Real Before / After Benchmarks */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-semibold text-accent-ink">
                06 · Measured Before &amp; After
              </p>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Local production benchmarks (Phase 0 → Phase 6)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted">
              <Gauge className="h-4 w-4 text-signal" aria-hidden="true" />
              Source: docs/BASELINE.md
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-hairline bg-surface shadow-e1">
            <table className="w-full min-w-[620px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                  <th className="px-4 py-3">Measurement</th>
                  <th className="px-4 py-3">Before (Phase 0)</th>
                  <th className="px-4 py-3">After (Phase 6)</th>
                  <th className="px-4 py-3">Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {BEFORE_AFTER_ROWS.map((row) => (
                  <tr key={row.metric}>
                    <td className="px-4 py-3 font-semibold text-ink">
                      {row.metric}
                    </td>
                    <td className="px-4 py-3 font-mono text-ink-muted">
                      {row.before}
                    </td>
                    <td className="px-4 py-3 font-mono font-medium text-ink">
                      {row.after}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="pass">{row.delta}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs leading-relaxed text-ink-muted">
            <strong className="font-semibold text-ink">Honest Best Practices note:</strong>{" "}
            Local Lighthouse Best Practices scored <code className="font-mono">77</code> on{" "}
            <code className="font-mono">127.0.0.1</code> exclusively due to one third-party cookie
            (<code className="font-mono">_cfuvid</code>) set by Clerk&apos;s development domain
            (<code className="font-mono">*.clerk.accounts.dev</code>, deducting -15 for third-party
            cookie and -8 for DevTools cookie issue). There are 0 first-party Best Practices
            deductions; binding a first-party Clerk custom domain in production resolves this.
          </p>
        </section>

        {/* 7. Testing, CI & Live AI Evals */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-semibold text-accent-ink">
                07 · Testing, CI &amp; AI Evaluations
              </p>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Automated verification on every push
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted">
              <TestTube2 className="h-4 w-4 text-accent-ink" aria-hidden="true" />
              .github/workflows/ci.yml
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {EVAL_SUITES.map((ev) => (
              <Card key={ev.suite} elevation="1" className="flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="pass">{ev.passRate}</Badge>
                    <span className="font-mono text-[10px] text-ink-muted">
                      {ev.reportPath}
                    </span>
                  </div>
                  <CardTitle className="pt-2 text-base">{ev.suite}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs leading-relaxed text-ink-muted">
                  <p>{ev.cases}</p>
                  <p className="font-medium text-ink">{ev.safety}</p>
                  <p className="font-mono text-[11px]">{ev.latency}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 8. Key Decisions & Trade-offs */}
        <section className="space-y-5">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-semibold text-accent-ink">
              08 · Key Decisions &amp; Trade-offs
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Why the architecture looks the way it does
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {DECISIONS.map((d) => (
              <Card key={d.title} elevation="1">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{d.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-ink-muted">
                  {d.rationale}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 9. What I Would Do Next + Design System Link */}
        <section className="grid grid-cols-1 gap-6 rounded-xl border border-hairline bg-surface p-6 shadow-e1 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <p className="font-mono text-xs font-semibold text-accent-ink">
              09 · What I Would Build Next
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
              Planned next iterations
            </h2>
            <ul className="space-y-2 text-xs leading-relaxed text-ink-muted">
              {NEXT_STEPS.map((step) => (
                <li key={step} className="flex items-start gap-2">
                  <GitBranch
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-ink"
                    aria-hidden="true"
                  />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-lg border border-hairline bg-canvas p-5 lg:col-span-5">
            <div className="space-y-2">
              <p className="font-mono text-xs font-semibold text-ink-muted">
                DESIGN &amp; ATTRIBUTION
              </p>
              <h3 className="font-display text-xl font-semibold text-ink">
                Built by Ajay Singh Rawat
              </h3>
              <p className="text-xs leading-relaxed text-ink-muted">
                Full-Stack &amp; AI Developer (MCA 2024–2026, BCA 2020–2023). Inspect
                the live Editorial Typesetting Studio token reference or browse the
                full source repository.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="accent" size="sm">
                <Link href="/design">
                  <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                  Open /design
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                  Repository
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a
                  href={GITHUB_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a
                  href={LINKEDIN_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

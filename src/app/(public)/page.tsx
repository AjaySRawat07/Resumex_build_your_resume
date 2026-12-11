import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Download, FileText, Globe } from "lucide-react";
import { cn } from "cn";
import {
  ATS_CHECKER_SAMPLE_PREVIEW,
  HERO_DEMO_REWRITE,
} from "@/config/sample-data";
import { buildResumixMetadata, getAppBaseUrl } from "@/lib/seo";
import { TEMPLATE_REGISTRY } from "@/components/templates/registry";
import { HeroWorkbenchClient } from "@/components/landing/HeroWorkbenchClient";
import { LazyHomeTemplateShowcase } from "@/components/landing/LazyHomeTemplateShowcase";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = buildResumixMetadata({
  title: "Resumix — Build an ATS-Ready Resume in Minutes",
  description:
    "Create ATS-optimized resumes without signing up. Tailor job-specific variants with hybrid deterministic + Gemini Flash AI scoring, switch between 20 templates, and export crisp vector PDFs.",
  path: "/",
});

const CAPABILITY_LEDGER = [
  {
    metric: "20",
    label: "A4 layouts across 8 engines",
    detail: "ATS classic, minimalist, student, photo, and executive presets.",
  },
  {
    metric: "PDF",
    label: "Selectable vector export",
    detail:
      "Generated cleanly with @react-pdf/renderer so parsers read every word.",
  },
  {
    metric: "0s",
    label: "Zero-login guest sandbox",
    detail:
      "Draft locally in localStorage; sign in only for cloud sync or Gemini AI.",
  },
  {
    metric: "AI",
    label: "Hybrid + Gemini Flash AI",
    detail:
      "Schema-validated keyword gaps, XYZ rewrites, and job-specific variants.",
  },
] as const;

export default function HomePage() {
  const baseUrl = getAppBaseUrl();
  const softwareAppJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Resumix",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: baseUrl,
    description:
      "AI resume builder and ATS optimizer featuring 20 A4 templates, hybrid deterministic + Gemini Flash ATS scoring, ATS X-Ray PDF text inspection, Fit to One Page tuning, and selectable vector PDF export.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      "20 A4 resume templates across 8 layout engines",
      "Hybrid deterministic and Gemini Flash AI ATS scoring",
      "ATS X-Ray real PDF text-extraction inspection",
      "Fit to One Page real PDF page-count tuner",
      "Selectable vector PDF export and public recruiter share links",
    ],
    author: {
      "@type": "Person",
      name: "Ajay Singh Rawat",
      url: "https://github.com/AjaySRawat07",
      sameAs: [
        "https://github.com/AjaySRawat07",
        "https://linkedin.com/in/engineer-ajay",
      ],
    },
  };

  return (
    <main className="overflow-x-hidden bg-canvas text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(softwareAppJsonLd),
        }}
      />

      {/* 1. Asymmetric Editorial Hero Workbench (Interactive Client Island) */}
      <HeroWorkbenchClient />

      {/* 2. Architectural Capabilities Ledger (Server Component, Elevation 0) */}
      <section className="border-y border-hairline bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-hairline px-4 sm:grid-cols-2 sm:divide-y-0 sm:px-6 lg:grid-cols-4 lg:divide-x">
          {CAPABILITY_LEDGER.map((item) => (
            <div
              key={item.label}
              className="space-y-1.5 py-6 sm:px-5 first:sm:pl-0 last:sm:pr-0"
            >
              <p className="font-mono text-lg font-bold tracking-tight text-accent-ink">
                {item.metric}
              </p>
              <h2 className="text-sm font-semibold text-ink">{item.label}</h2>
              <p className="text-xs leading-relaxed text-ink-muted">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Asymmetric Editorial Bento (Server Component) */}
      <section className="mx-auto max-w-7xl space-y-6 px-4 py-16 sm:px-6 lg:py-22">
        <div className="max-w-xl space-y-2">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            One master resume. Tailored for every role.
          </h2>
          <p className="text-base leading-relaxed text-ink-muted">
            Keep a single structured source of truth, branch targeted variants
            per job description, and export crisp PDFs or recruiter links.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Wide Anchor Panel (7 cols, Bond Sheet, Elevation 2) */}
          <div className="flex min-w-0 flex-col justify-between gap-6 rounded-lg border border-hairline bg-surface p-6 shadow-e2 lg:col-span-7">
            <div className="space-y-2">
              <Badge variant="accent">Job description customizer</Badge>
              <h3 className="font-display text-2xl font-semibold tracking-tight text-ink">
                Surface missing keywords and rewrite vague bullets without
                inventing facts
              </h3>
              <p className="text-sm leading-relaxed text-ink-muted">
                Paste any posting in the 3-panel AI studio to inspect matched
                vs. missing skills and review side-by-side XYZ rewrites before
                applying them to your draft.
              </p>
            </div>

            <div className="space-y-3 rounded-md border border-hairline bg-canvas p-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {HERO_DEMO_REWRITE.matchedAfter.map((kw) => (
                  <Badge key={kw} variant="pass">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    {kw}
                  </Badge>
                ))}
              </div>
              <div className="space-y-1.5 text-xs">
                <p className="text-ink-muted line-through">
                  {HERO_DEMO_REWRITE.weakBullet}
                </p>
                <p className="rounded-sm border border-signal/25 bg-signal-tint px-2.5 py-2 font-medium text-ink">
                  {HERO_DEMO_REWRITE.strongBullet}
                </p>
              </div>
            </div>

            <div>
              <Button asChild variant="outline" size="sm">
                <Link href="/editor-preview">
                  Try the 3-panel editor
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          {/* High-Contrast Inverted Companion Panel (5 cols, Carbon Ink) */}
          <div className="flex min-w-0 flex-col justify-between gap-6 rounded-lg border border-ink bg-ink p-6 text-ink-invert shadow-e2 lg:col-span-5">
            <div className="space-y-2">
              <span className="inline-flex rounded-[var(--radius-xs)] border border-white/20 bg-white/10 px-2 py-0.5 font-mono text-xs font-medium text-white dark:border-ink-invert/20 dark:bg-ink-invert/10 dark:text-ink-invert">
                Vector PDF &amp; /r/ links
              </span>
              <h3 className="font-display text-2xl font-semibold tracking-tight">
                Share cleanly anywhere recruiters review candidates
              </h3>
              <p className="text-sm leading-relaxed opacity-85">
                Download machine-selectable A4 PDFs straight from the browser, or
                flip a single toggle to publish a distraction-free recruiter link
                with zero private notes exposed.
              </p>
            </div>

            <div className="space-y-2.5 rounded-md border border-white/15 bg-white/5 p-4 dark:border-ink-invert/15 dark:bg-ink-invert/5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 font-mono">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Rohan_Deshmukh_Resumix.pdf
                </span>
                <span className="rounded-[var(--radius-xs)] bg-white/15 px-1.5 py-0.5 font-mono text-[11px]">
                  Vector
                </span>
              </div>
              <div className="h-px bg-white/15 dark:bg-ink-invert/15" />
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 font-mono opacity-90">
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  /r/rohan-deshmukh
                </span>
                <span className="font-sans text-[11px] opacity-85">
                  Toggleable privacy
                </span>
              </div>
            </div>

            <div>
              <Button
                asChild
                variant="secondary"
                size="sm"
                className="bg-surface text-ink hover:bg-surface/90"
              >
                <Link href="/templates">
                  Explore 20 templates
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Full-Width Split Strip (12 cols, Elevation 0 Hairline Paper Band) */}
          <div className="grid min-w-0 grid-cols-1 items-center gap-6 rounded-lg border border-hairline bg-surface-subtle/50 p-6 shadow-e0 lg:col-span-12 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-6">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-ink-muted">
                <FileText
                  className="h-3.5 w-3.5 text-accent-ink"
                  aria-hidden="true"
                />
                PDF parser &amp; gap audit
              </div>
              <h3 className="font-display text-2xl font-semibold tracking-tight text-ink">
                Already have a PDF resume? Upload it for an instant ATS check.
              </h3>
              <p className="text-sm leading-relaxed text-ink-muted">
                Files are checked server-side for size and PDF magic bytes,
                parsed into structured fields, and ready to open directly inside
                the AI editor.
              </p>
              <div className="pt-2">
                <Button asChild variant="accent" size="sm">
                  <Link href="/ats-checker">
                    Run free ATS check
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-6">
              {ATS_CHECKER_SAMPLE_PREVIEW.metrics.map((metric) => (
                <div
                  key={metric.id}
                  className="rounded-md border border-hairline bg-surface p-3.5 shadow-e0"
                >
                  <p className="text-xs font-medium text-ink-muted">
                    {metric.label}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-ink">
                    {metric.score}%
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        metric.tone === "signal"
                          ? "bg-signal"
                          : metric.tone === "warn"
                            ? "bg-warn"
                            : "bg-accent-ink"
                      )}
                      style={{ width: `${metric.score}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-ink-muted">
                    Sample benchmark
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Live Template Specimen Shelf (Lazy-loaded below the fold) */}
      <section className="border-t border-hairline bg-surface py-16 lg:py-22">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Start with a proven layout
              </h2>
              <p className="max-w-xl text-base text-ink-muted">
                Every template renders identically in the live preview and in
                exported vector PDFs.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/templates">
                Browse all {TEMPLATE_REGISTRY.length} templates
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <LazyHomeTemplateShowcase />
        </div>
      </section>

      {/* 5. Quiet Editorial Closing Band (Server Component) */}
      <section className="border-t border-hairline bg-canvas py-14">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Start writing in ten seconds.
            </h2>
            <p className="text-sm text-ink-muted">
              No account needed to edit or export a vector PDF. Sign in only
              when you want cloud variants or Gemini AI analysis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg" variant="default">
              <Link href="/editor-preview">Open guest editor</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/templates">Explore templates</Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/architecture">
                Architecture &amp; evals
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}

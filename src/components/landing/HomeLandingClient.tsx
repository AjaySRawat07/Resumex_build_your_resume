"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import {
  ArrowRight,
  Check,
  Download,
  FileText,
  Globe,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import { cn } from "cn";
import { HERO_COLOR_THEMES } from "@/config/navigation";
import {
  ATS_CHECKER_SAMPLE_PREVIEW,
  HERO_DEMO_REWRITE,
} from "@/config/sample-data";
import {
  HERO_ITEM,
  HERO_SEQUENCE,
  TEMPLATE_SWAP,
} from "@/lib/motion";
import { PERSONA_SEEDS } from "@/types/resume";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import {
  getTemplateFromRegistry,
  TEMPLATE_REGISTRY,
  type TemplateGalleryCategory,
} from "@/components/templates/registry";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { TemplateShowcaseGrid } from "@/components/templates/TemplateShowcaseGrid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScoreRing } from "@/components/shared/ScoreRing";

const HERO_PRESET_IDS = [
  { id: "white-minimalist-timeline", shortLabel: "Timeline" },
  { id: "harvard-ats-classic", shortLabel: "Classic ATS" },
  { id: "charcoal-dark-sidebar", shortLabel: "Executive" },
] as const;

const CAPABILITY_LEDGER = [
  {
    metric: "20",
    label: "A4 layouts across 8 engines",
    detail: "ATS classic, minimalist, student, photo, and executive presets.",
  },
  {
    metric: "PDF",
    label: "Selectable vector export",
    detail: "Generated cleanly with @react-pdf/renderer so parsers read every word.",
  },
  {
    metric: "0s",
    label: "Zero-login guest sandbox",
    detail: "Draft locally in localStorage; sign in only for cloud sync or Gemini AI.",
  },
  {
    metric: "AI",
    label: "Gemini 2.5 Flash tailoring",
    detail: "Schema-validated keyword gaps, XYZ rewrites, and job-specific variants.",
  },
] as const;

const HOME_SHOWCASE_CATEGORIES: TemplateGalleryCategory[] = [
  "All Templates",
  "Trending",
  "ATS Simple",
  "Minimalist",
  "Modern",
  "Photo CV",
  "Tech & FAANG",
  "Student",
  "Executive",
];

export function HomeLandingClient() {
  const { templateId, accentColor, setTemplateId, setAccentColor } =
    useGuestResumeStore();

  const [demoRewritten, setDemoRewritten] = useState(false);

  const activeEntry = getTemplateFromRegistry(templateId);
  const currentIdx = Math.max(
    0,
    TEMPLATE_REGISTRY.findIndex((t) => t.id === activeEntry.id)
  );

  // Live interactive sample resume shown in the Hero Workbench.
  // Toggling "Rewrite weak bullet" updates the live A4 resume paper directly.
  const heroResumeData = useMemo(() => {
    const base = PERSONA_SEEDS["fullstack-engineer"];
    const firstExp = base.experience[0];
    if (!firstExp) return base;

    return {
      ...base,
      experience: [
        {
          ...firstExp,
          bullets: [
            demoRewritten
              ? HERO_DEMO_REWRITE.strongBullet
              : HERO_DEMO_REWRITE.weakBullet,
            ...firstExp.bullets.slice(1),
          ],
        },
        ...base.experience.slice(1),
      ],
    };
  }, [demoRewritten]);

  const handleCycleTemplate = () => {
    const next = TEMPLATE_REGISTRY[(currentIdx + 1) % TEMPLATE_REGISTRY.length];
    setTemplateId(next.id);
    setAccentColor(next.defaultAccentColor);
  };

  const demoScore = demoRewritten
    ? HERO_DEMO_REWRITE.afterScore
    : HERO_DEMO_REWRITE.beforeScore;
  const demoKeywords = demoRewritten
    ? HERO_DEMO_REWRITE.matchedAfter
    : HERO_DEMO_REWRITE.matchedBefore;

  return (
    <main className="overflow-x-hidden bg-canvas text-ink">
      {/* 1. Asymmetric Editorial Hero Workbench — THE ONE MEMORABLE MOMENT */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:pb-22 lg:pt-12">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Column (5 cols): Editorial Copy + Tactile Workbench Controls */}
          <m.div
            variants={HERO_SEQUENCE}
            initial="hidden"
            animate="visible"
            className="min-w-0 space-y-6 lg:col-span-5 lg:pt-2"
          >
            <m.div variants={HERO_ITEM} className="space-y-4">
              <h1 className="font-display text-[36px] font-semibold leading-[1.06] tracking-[-0.028em] text-ink sm:text-[48px] xl:text-[54px]">
                Build a resume that reads sharp to{" "}
                <span className="italic text-accent-ink">humans</span> and
                parsers alike.
              </h1>
              <p className="max-w-md text-base leading-relaxed text-ink-muted">
                Typeset an ATS-safe A4 resume in the guest sandbox, tailor
                bullets to any job description with Gemini AI, and export
                selectable vector PDFs.
              </p>
            </m.div>

            <m.div
              variants={HERO_ITEM}
              className="flex flex-wrap items-center gap-3"
            >
              <Button asChild size="lg" variant="default">
                <Link href="/onboarding">
                  Start building — free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/ats-checker">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Scan an existing PDF
                </Link>
              </Button>
            </m.div>

            {/* Interactive Workbench Controls (Template + Ink + Live Bullet Rewrite Demo) */}
            <m.div
              variants={HERO_ITEM}
              className="space-y-4 rounded-lg border border-hairline bg-surface p-4 shadow-e1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Try the live A4 specimen
                </span>
                <span className="font-mono text-[11px] text-ink-muted">
                  Sample preview
                </span>
              </div>

              {/* Template Switch Row */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-ink-muted">Layout</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {HERO_PRESET_IDS.map((item) => {
                    const preset = getTemplateFromRegistry(item.id);
                    const isActive = activeEntry.id === preset.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          setTemplateId(preset.id);
                          setAccentColor(preset.defaultAccentColor);
                        }}
                        className={cn(
                          "cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
                          isActive
                            ? "border-accent-ink bg-accent-tint font-semibold text-accent-ink"
                            : "border-hairline bg-canvas text-ink-muted hover:border-ink/25 hover:text-ink"
                        )}
                      >
                        {item.shortLabel}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={handleCycleTemplate}
                    className="cursor-pointer rounded-md border border-dashed border-hairline px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-ink/30 hover:text-ink"
                  >
                    Next ({currentIdx + 1}/{TEMPLATE_REGISTRY.length})
                  </button>
                </div>
              </div>

              {/* Accent Ink Swatches */}
              <div className="flex items-center justify-between gap-3 border-t border-hairline pt-3">
                <span className="text-xs font-medium text-ink-muted">
                  Accent ink
                </span>
                <div className="flex items-center gap-2">
                  {HERO_COLOR_THEMES.map((swatch) => {
                    const isActive =
                      accentColor.toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        aria-label={`Select ${swatch.label} ink`}
                        aria-pressed={isActive}
                        onClick={() => setAccentColor(swatch.hex)}
                        className={cn(
                          "h-6 w-6 cursor-pointer rounded-full border border-hairline transition-transform duration-150 hover:scale-110",
                          isActive &&
                            "ring-2 ring-accent-ink ring-offset-2 ring-offset-surface"
                        )}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Interactive Impact Rewrite Demo */}
              <div className="space-y-2.5 border-t border-hairline pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-muted">
                    Watch ATS impact live (sample bullet)
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-signal">
                    {demoKeywords.length}/6 terms
                  </span>
                </div>
                <p
                  className={cn(
                    "rounded-sm border px-3 py-2 text-xs leading-relaxed transition-colors",
                    demoRewritten
                      ? "border-signal/30 bg-signal-tint text-ink"
                      : "border-hairline bg-canvas text-ink-muted"
                  )}
                >
                  {demoRewritten
                    ? HERO_DEMO_REWRITE.strongBullet
                    : HERO_DEMO_REWRITE.weakBullet}
                </p>
                <Button
                  variant={demoRewritten ? "outline" : "accent"}
                  size="sm"
                  onClick={() => setDemoRewritten((prev) => !prev)}
                  className="h-auto min-h-9 w-full whitespace-normal py-2 text-center"
                >
                  {demoRewritten ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Show weak original bullet
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Rewrite weak bullet in live A4 preview
                    </>
                  )}
                </Button>
              </div>
            </m.div>
          </m.div>

          {/* Right Column (7 cols): Docked Telemetry Strip + Physical White A4 Paper Specimen */}
          <div className="min-w-0 lg:col-span-7">
            <div className="rounded-xl border border-hairline bg-surface-subtle/50 p-4 shadow-e1 sm:p-6">
              {/* Docked Telemetry Bar */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-hairline bg-surface px-3.5 py-2.5 shadow-e1">
                <div className="flex items-center gap-3">
                  <ScoreRing
                    score={demoScore}
                    size="sm"
                  />
                  <div className="hidden sm:block">
                    <p className="text-xs font-semibold text-ink">
                      {activeEntry.name}
                    </p>
                    <p className="font-mono text-[11px] text-ink-muted">
                      {demoRewritten
                        ? "Sample bullet quantified (+25 pts)"
                        : "Sample demo · click Rewrite to test"}
                    </p>
                  </div>
                </div>

                <Button asChild variant="outline" size="xs">
                  <Link href="/editor-preview">Open in editor</Link>
                </Button>
              </div>

              {/* Sacred Pure White A4 Specimen */}
              <div className="a4-paper-sheet mx-auto max-w-[490px] overflow-hidden rounded-sm border border-hairline shadow-e4">
                <AnimatePresence mode="wait">
                  <m.div
                    key={`${activeEntry.id}-${demoRewritten ? "strong" : "weak"}`}
                    variants={TEMPLATE_SWAP}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <ScaledTemplatePreview
                      templateId={activeEntry.id}
                      data={heroResumeData}
                      accentColor={accentColor}
                      initialScale={0.61}
                    />
                  </m.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Architectural Capabilities Ledger (Hairline-Ruled, Elevation 0) */}
      <section className="border-y border-hairline bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-hairline px-4 sm:grid-cols-2 sm:divide-y-0 sm:px-6 lg:grid-cols-4 lg:divide-x">
          {CAPABILITY_LEDGER.map((item) => (
            <div key={item.label} className="space-y-1.5 py-6 sm:px-5 first:sm:pl-0 last:sm:pr-0">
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

      {/* 3. Asymmetric Editorial Bento (Replaces 3 Repetitive Alternating Rows) */}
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
              <p className="text-sm leading-relaxed opacity-80">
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
                <span className="font-sans text-[11px] opacity-75">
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
                <FileText className="h-3.5 w-3.5 text-accent-ink" aria-hidden="true" />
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

      {/* 4. Live Template Specimen Shelf */}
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

          <Suspense
            fallback={
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-80 rounded-lg" />
                ))}
              </div>
            }
          >
            <TemplateShowcaseGrid
              categories={HOME_SHOWCASE_CATEGORIES}
              maxItems={8}
              showColorOverride={false}
              showRecommendationBanner={false}
              gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            />
          </Suspense>
        </div>
      </section>

      {/* 5. Quiet Editorial Closing Band */}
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
          </div>
        </div>
      </section>
    </main>
  );
}

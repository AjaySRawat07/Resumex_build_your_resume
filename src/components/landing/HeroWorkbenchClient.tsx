"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import { ArrowRight, RotateCcw, Sparkles, Upload } from "lucide-react";
import { cn } from "cn";
import { HERO_COLOR_THEMES } from "@/config/navigation";
import { HERO_DEMO_REWRITE } from "@/config/sample-data";
import { HERO_ITEM, HERO_SEQUENCE, TEMPLATE_SWAP } from "@/lib/motion";
import { PERSONA_SEEDS } from "@/types/resume";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import {
  getTemplateFromRegistry,
  TEMPLATE_REGISTRY,
} from "@/components/templates/registry";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { Button } from "@/components/ui/button";
import { ScoreRing } from "@/components/shared/ScoreRing";

const HERO_PRESET_IDS = [
  { id: "white-minimalist-timeline", shortLabel: "Timeline" },
  { id: "harvard-ats-classic", shortLabel: "Classic ATS" },
  { id: "charcoal-dark-sidebar", shortLabel: "Executive" },
] as const;

export function HeroWorkbenchClient() {
  const { templateId, accentColor, setTemplateId, setAccentColor } =
    useGuestResumeStore();

  const [demoRewritten, setDemoRewritten] = useState(false);

  const activeEntry = getTemplateFromRegistry(templateId);
  const currentIdx = Math.max(
    0,
    TEMPLATE_REGISTRY.findIndex((t) => t.id === activeEntry.id)
  );

  // Live interactive sample resume shown in the Hero Workbench.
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
    const next =
      TEMPLATE_REGISTRY[(currentIdx + 1) % TEMPLATE_REGISTRY.length];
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
              <span className="italic text-accent-ink">humans</span> and parsers
              alike.
            </h1>
            <p className="max-w-md text-base leading-relaxed text-ink-muted">
              Typeset an ATS-safe A4 resume in the guest sandbox, tailor bullets
              to any job description with Gemini AI, and export selectable
              vector PDFs.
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
                <ScoreRing score={demoScore} size="sm" />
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

            {/* Sacred Pure White A4 Specimen (marked inert so decorative sample H1s don't clash with page outline) */}
            <div
              role="region"
              aria-label={`Live sample A4 resume preview using ${activeEntry.name}`}
              className="a4-paper-sheet mx-auto max-w-[490px] overflow-hidden rounded-sm border border-hairline shadow-e4"
            >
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
                    inertPreview
                  />
                </m.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useId, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { m } from "framer-motion";
import {
  CheckCircle2,
  Eye,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { MOTION_SPRINGS } from "@/lib/motion";
import {
  getOnboardingRecommendation,
  useGuestResumeStore,
} from "@/store/useGuestResumeStore";
import { ATS_XRAY_MEASURED_PASS_IDS } from "@/components/templates/ats-xray-results";
import {
  GALLERY_ACCENT_SWATCHES,
  getTemplateFromRegistry,
  TEMPLATE_FILTER_CATEGORIES,
  TEMPLATE_REGISTRY,
  type TemplateGalleryCategory,
  type TemplatePresetConfig,
} from "@/components/templates/registry";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface TemplateShowcaseGridProps {
  categories?: TemplateGalleryCategory[];
  maxItems?: number;
  showColorOverride?: boolean;
  showRecommendationBanner?: boolean;
  gridClassName?: string;
  /** Cards at or beyond this index lazy-mount via IntersectionObserver. */
  lazyFromIndex?: number;
}

function resolveCategoryParam(
  raw: string | null,
  allowed: TemplateGalleryCategory[]
): TemplateGalleryCategory {
  if (!raw) return allowed[0] ?? "All Templates";
  const match = allowed.find((c) => c.toLowerCase() === raw.toLowerCase());
  return match ?? allowed[0] ?? "All Templates";
}

export function TemplateShowcaseGrid({
  categories = TEMPLATE_FILTER_CATEGORIES,
  maxItems,
  showColorOverride = true,
  showRecommendationBanner = false,
  gridClassName = "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
  lazyFromIndex = 2,
}: TemplateShowcaseGridProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabUnderlineId = useId();

  const fromOnboarding = searchParams.get("from") === "onboarding";
  const categoryQuery = searchParams.get("category");

  const {
    goal,
    experienceLevel,
    templateId,
    resumeData,
    setTemplateId,
    setAccentColor,
  } = useGuestResumeStore();

  const [categorySelection, setCategorySelection] = useState<{
    query: string | null;
    category: TemplateGalleryCategory;
  }>(() => ({
    query: categoryQuery,
    category: resolveCategoryParam(categoryQuery, categories),
  }));
  const activeCategory =
    categorySelection.query === categoryQuery
      ? categorySelection.category
      : resolveCategoryParam(categoryQuery, categories);
  const setActiveCategory = (category: TemplateGalleryCategory) => {
    setCategorySelection({ query: categoryQuery, category });
  };
  const [accentOverride, setAccentOverride] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] =
    useState<TemplatePresetConfig | null>(null);
  const [zoomPercent, setZoomPercent] = useState(100);

  const activeCanonicalId = getTemplateFromRegistry(templateId).id;
  const recommended = getOnboardingRecommendation(goal, experienceLevel);
  const recommendedEntry = TEMPLATE_REGISTRY.find(
    (t) => t.id === recommended.templateId
  );

  const matchingTemplates = TEMPLATE_REGISTRY.filter((tpl) => {
    if (activeCategory === "All Templates") return true;
    return tpl.categories.includes(activeCategory);
  });

  const visibleTemplates =
    typeof maxItems === "number"
      ? matchingTemplates.slice(0, maxItems)
      : matchingTemplates;

  const handleUseTemplate = (tpl: TemplatePresetConfig) => {
    setTemplateId(tpl.id);
    setAccentColor(accentOverride ?? tpl.defaultAccentColor);
    toast.success("Template selected", {
      description: `${tpl.name} saved to your local draft.`,
    });
    router.push("/editor-preview");
  };

  return (
    <div className="space-y-6">
      {/* Onboarding Recommendation Banner */}
      {showRecommendationBanner && fromOnboarding && recommendedEntry && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-signal/25 bg-signal-tint px-4 py-3 text-sm">
          <div className="flex items-center gap-2.5 text-ink">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-signal"
              aria-hidden="true"
            />
            <span>
              Recommended for your goal &amp; experience:{" "}
              <strong className="font-semibold text-signal">
                {recommendedEntry.name}
              </strong>
            </span>
          </div>
          <Button
            variant="accent"
            size="sm"
            onClick={() => handleUseTemplate(recommendedEntry)}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Start with recommended
          </Button>
        </div>
      )}

      {/* Editorial Underline Category Tabs + Accent Ink Swatches */}
      <div className="flex flex-col gap-4 border-b border-hairline pb-3 lg:flex-row lg:items-end lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter templates by category"
          className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-1"
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "relative shrink-0 cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                  isActive
                    ? "font-semibold text-ink"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                <span className="relative z-10">{cat}</span>
                {isActive && (
                  <m.span
                    layoutId={`cat-underline-${tabUnderlineId}`}
                    transition={MOTION_SPRINGS.snappy}
                    className="absolute inset-x-2 -bottom-1 h-0.5 rounded-full bg-accent-ink"
                  />
                )}
              </button>
            );
          })}
        </div>

        {showColorOverride && (
          <div className="flex shrink-0 items-center gap-2.5 pb-1">
            <span className="text-xs font-medium text-ink-muted">
              Accent ink
            </span>
            <div className="flex items-center gap-1.5">
              {GALLERY_ACCENT_SWATCHES.map((swatch) => {
                const isSelected = accentOverride === swatch.hex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    aria-label={`Apply ${swatch.label} accent ink`}
                    aria-pressed={isSelected}
                    onClick={() =>
                      setAccentOverride(isSelected ? null : swatch.hex)
                    }
                    className={cn(
                      "h-6 w-6 cursor-pointer rounded-full border border-hairline transition-transform duration-150 hover:scale-110",
                      isSelected &&
                        "ring-2 ring-accent-ink ring-offset-2 ring-offset-canvas"
                    )}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
              {accentOverride && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Reset template accent inks"
                  onClick={() => setAccentOverride(null)}
                  className="text-ink-muted hover:text-ink"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Responsive Template Grid — Real Keyboard-Accessible Button Controls (F-10) */}
      <div className={cn("grid gap-5", gridClassName)}>
        {visibleTemplates.map((tpl, idx) => {
          const isRecommended =
            showRecommendationBanner &&
            fromOnboarding &&
            tpl.id === recommended.templateId;
          const isSelected = tpl.id === activeCanonicalId;

          return (
            <article
              key={tpl.id}
              style={{
                contentVisibility: "auto",
                containIntrinsicSize: "280px 440px",
              }}
              className={cn(
                "group flex flex-col rounded-lg border bg-surface p-3 transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-0.5 hover:shadow-e2",
                isRecommended || isSelected
                  ? "border-accent-ink shadow-e2"
                  : "border-hairline shadow-e1"
              )}
            >
              {/* Accessible Primary Preview Trigger Button (sibling overlay avoids label-content-name mismatch) */}
              <div className="relative overflow-hidden rounded-md border border-hairline bg-surface-subtle/60 p-2">
                <div
                  aria-hidden="true"
                  className="a4-paper-sheet overflow-hidden rounded-sm border border-hairline shadow-e0"
                >
                  <ScaledTemplatePreview
                    templateId={tpl.id}
                    data={resumeData}
                    accentColor={accentOverride ?? tpl.defaultAccentColor}
                    initialScale={0.26}
                    lazy={idx >= lazyFromIndex}
                    inertPreview
                  />
                </div>
                <button
                  type="button"
                  aria-label={`Preview ${tpl.name} full A4 template`}
                  onClick={() => {
                    setZoomPercent(100);
                    setPreviewTemplate(tpl);
                  }}
                  className="absolute inset-0 z-10 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
                />

                {/* Status Badges */}
                <div className="pointer-events-none absolute right-3 top-3 z-20 flex flex-wrap justify-end gap-1">
                  {isRecommended && <Badge variant="pass">Recommended</Badge>}
                  {ATS_XRAY_MEASURED_PASS_IDS.has(tpl.id) ? (
                    <Badge
                      variant="pass"
                      title="Verified clean linear text extraction in ATS X-Ray"
                    >
                      ATS-safe
                    </Badge>
                  ) : (
                    tpl.badges.slice(0, 1).map((badge) => (
                      <Badge
                        key={badge.label}
                        variant={
                          badge.tone === "emerald"
                            ? "pass"
                            : badge.tone === "indigo"
                              ? "accent"
                              : "warn"
                        }
                      >
                        {badge.label}
                      </Badge>
                    ))
                  )}
                </div>
              </div>

              {/* Template Metadata & Explicit Accessible Actions */}
              <div className="mt-3 flex flex-1 flex-col justify-between gap-3 px-0.5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 text-sm font-semibold tracking-tight text-ink">
                      {tpl.name}
                    </h3>
                    {tpl.showPhoto && (
                      <Badge variant="secondary" className="shrink-0">
                        Photo
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {tpl.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 border-t border-hairline/70 pt-2.5">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => handleUseTemplate(tpl)}
                    className="flex-1"
                  >
                    Use This Template
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Preview ${tpl.name}`}
                    onClick={() => {
                      setZoomPercent(100);
                      setPreviewTemplate(tpl);
                    }}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Full Zoomable A4 Preview Dialog */}
      <Dialog
        open={Boolean(previewTemplate)}
        onOpenChange={(open) => {
          if (!open) setPreviewTemplate(null);
        }}
      >
        <DialogContent className="flex max-h-[92vh] max-w-4xl flex-col overflow-hidden p-0">
          {previewTemplate && (
            <>
              <DialogHeader className="border-b border-hairline bg-canvas px-6 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
                  <div>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                      {previewTemplate.name}
                      {previewTemplate.badges.slice(0, 1).map((b) => (
                        <Badge
                          key={b.label}
                          variant={
                            b.tone === "emerald"
                              ? "pass"
                              : b.tone === "indigo"
                                ? "accent"
                                : "warn"
                          }
                        >
                          {b.label}
                        </Badge>
                      ))}
                    </DialogTitle>
                    <DialogDescription className="mt-0.5">
                      {previewTemplate.description}
                    </DialogDescription>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 rounded-md border border-hairline bg-surface px-1.5 py-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Zoom out"
                        onClick={() =>
                          setZoomPercent((z) => Math.max(70, z - 15))
                        }
                      >
                        <ZoomOut className="h-3.5 w-3.5" />
                      </Button>
                      <span className="min-w-[44px] text-center font-mono text-xs font-semibold tabular-nums text-ink">
                        {zoomPercent}%
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Zoom in"
                        onClick={() =>
                          setZoomPercent((z) => Math.min(130, z + 15))
                        }
                      >
                        <ZoomIn className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <Button
                      variant="accent"
                      size="sm"
                      onClick={() => handleUseTemplate(previewTemplate)}
                    >
                      Use This Template
                    </Button>
                  </div>
                </div>
              </DialogHeader>

              <div className="flex-1 overflow-auto bg-surface-subtle/60 p-6">
                <div
                  className="a4-paper-sheet mx-auto overflow-hidden rounded-sm border border-hairline shadow-e4 transition-[max-width] duration-200"
                  style={{
                    maxWidth: `${Math.round(580 * (zoomPercent / 100))}px`,
                  }}
                >
                  <ScaledTemplatePreview
                    templateId={previewTemplate.id}
                    data={resumeData}
                    accentColor={
                      accentOverride ?? previewTemplate.defaultAccentColor
                    }
                    initialScale={0.73 * (zoomPercent / 100)}
                  />
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

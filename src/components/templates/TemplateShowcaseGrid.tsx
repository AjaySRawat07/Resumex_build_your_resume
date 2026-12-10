"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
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
import {
  getOnboardingRecommendation,
  useGuestResumeStore,
} from "@/store/useGuestResumeStore";
import {
  GALLERY_ACCENT_SWATCHES,
  TEMPLATE_FILTER_CATEGORIES,
  TEMPLATE_REGISTRY,
  getTemplateFromRegistry,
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
import { ShimmerButton } from "@/components/motion/ShimmerButton";

interface TemplateShowcaseGridProps {
  categories?: TemplateGalleryCategory[];
  maxItems?: number;
  showColorOverride?: boolean;
  showRecommendationBanner?: boolean;
  gridClassName?: string;
}

function resolveCategoryParam(
  raw: string | null,
  allowed: TemplateGalleryCategory[]
): TemplateGalleryCategory {
  if (!raw) return allowed[0] ?? "All Templates";
  const normalized = raw.trim().toLowerCase();
  const match = allowed.find((c) => c.toLowerCase() === normalized);
  return match ?? allowed[0] ?? "All Templates";
}

export function TemplateShowcaseGrid({
  categories = TEMPLATE_FILTER_CATEGORIES,
  maxItems,
  showColorOverride = true,
  showRecommendationBanner = false,
  gridClassName = "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
}: TemplateShowcaseGridProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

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
    toast.success("Template selected! Ready for the AI Editor", {
      description: `${tpl.name} saved to your local Resumix draft.`,
    });
    router.push("/editor-preview");
  };

  return (
    <div className="space-y-6">
      {/* Onboarding Recommendation Banner */}
      {showRecommendationBanner && fromOnboarding && recommendedEntry && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-[#ECFDF5] px-5 py-3.5 text-emerald-950 shadow-2xs dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-100">
          <div className="flex items-center gap-2.5 text-sm">
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#10B981]" />
            <span>
              <strong className="font-bold">
                Recommended for your goal &amp; experience:
              </strong>{" "}
              <span className="font-semibold text-[#065F46] dark:text-emerald-300">
                {recommendedEntry.name}
              </span>
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setZoomPercent(100);
              setPreviewTemplate(recommendedEntry);
            }}
            className="cursor-pointer rounded-full border-emerald-300 bg-white text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
          >
            Preview Recommendation
          </Button>
        </div>
      )}

      {/* Interactive Filter Tabs + Optional Accent Color Override */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={cn(
                  "relative shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors",
                  isActive
                    ? "font-semibold text-white"
                    : "border border-zinc-200/90 bg-white text-[#1E293B] shadow-2xs hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="active-template-gallery-pill"
                    transition={{
                      type: "spring",
                      stiffness: 420,
                      damping: 34,
                    }}
                    className="absolute inset-0 rounded-full bg-[#4F46E5] shadow-[0_6px_16px_-4px_rgba(79,70,229,0.45)]"
                  />
                )}
                <span className="relative z-10">{category}</span>
              </button>
            );
          })}
        </div>

        {showColorOverride && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span className="text-[12.5px] font-medium text-zinc-600 dark:text-zinc-400">
              Accent override:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Use original template palettes"
                title="Original signature palettes"
                onClick={() => setAccentOverride(null)}
                className={cn(
                  "inline-flex h-6 cursor-pointer items-center gap-1 rounded-full border px-2 text-[11px] font-semibold transition-colors",
                  accentOverride === null
                    ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                )}
              >
                <RotateCcw className="h-3 w-3" />
                Original
              </button>
              {GALLERY_ACCENT_SWATCHES.map((swatch) => {
                const isSelected = accentOverride === swatch.hex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    aria-label={`Override accent color with ${swatch.label}`}
                    onClick={() => setAccentOverride(swatch.hex)}
                    className={cn(
                      "h-6 w-6 cursor-pointer rounded-full transition-transform hover:scale-110",
                      isSelected &&
                        "ring-2 ring-[#4F46E5] ring-offset-2 ring-offset-[#FAF9F6] dark:ring-offset-background"
                    )}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Responsive 2/3/4/5 Columns Grid of Live Scaled Templates */}
      <div className={cn("grid gap-4 sm:gap-5", gridClassName)}>
        {visibleTemplates.map((tpl) => {
          const isRecommended =
            showRecommendationBanner &&
            fromOnboarding &&
            recommended.templateId === tpl.id;
          const isSelected = activeCanonicalId === tpl.id;

          return (
            <div
              key={tpl.id}
              className={cn(
                "group flex h-full flex-col rounded-2xl bg-white p-3 transition-all duration-200 hover:-translate-y-1 hover:border-[#4F46E5] dark:bg-card",
                isRecommended || isSelected
                  ? "border-2 border-[#4F46E5] shadow-[0_18px_42px_-12px_rgba(79,70,229,0.2)]"
                  : "border border-zinc-200/80 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.08)] hover:shadow-[0_18px_38px_-12px_rgba(15,23,42,0.14)] dark:border-zinc-800"
              )}
            >
              {/* Scaled Real Template Component Preview */}
              <div
                onClick={() => {
                  setZoomPercent(100);
                  setPreviewTemplate(tpl);
                }}
                className="relative cursor-pointer overflow-hidden rounded-xl bg-[#F4F2ED] p-2 dark:bg-zinc-900"
              >
                <ScaledTemplatePreview
                  templateId={tpl.id}
                  data={resumeData}
                  accentColor={accentOverride ?? tpl.defaultAccentColor}
                  initialScale={0.26}
                  className="rounded-lg border border-zinc-200/80 shadow-sm"
                />

                {/* Top-Right Corner Badges */}
                <div className="absolute right-3 top-3 flex flex-wrap justify-end gap-1">
                  {isRecommended && (
                    <span className="rounded-full border border-emerald-300 bg-[#10B981] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                      Recommended
                    </span>
                  )}
                  {tpl.badges.slice(0, 1).map((badge) => (
                    <span
                      key={badge.label}
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-2xs",
                        badge.tone === "emerald" &&
                          "border border-emerald-200 bg-[#ECFDF5] text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-300",
                        badge.tone === "indigo" &&
                          "border border-indigo-200 bg-[#EEF2FF] text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/90 dark:text-indigo-300",
                        badge.tone === "amber" &&
                          "border border-amber-200 bg-[#FEF3C7] text-amber-800 dark:border-amber-800 dark:bg-amber-950/90 dark:text-amber-300"
                      )}
                    >
                      {badge.label}
                    </span>
                  ))}
                </div>

                    {/* Hover / Tap Overlay */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100 dark:bg-zinc-950/80">
                      <ShimmerButton
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUseTemplate(tpl);
                        }}
                        className="rounded-full px-3.5 text-[11px] shadow-[0_8px_20px_-4px_rgba(79,70,229,0.45)] sm:px-4 sm:text-xs"
                      >
                        Use This Template
                      </ShimmerButton>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setZoomPercent(100);
                          setPreviewTemplate(tpl);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0F172A] underline underline-offset-4 hover:text-[#4F46E5] dark:text-white"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                    </div>
              </div>

              {/* Card Footer Info */}
              <div className="mt-3 flex flex-1 flex-col justify-between px-0.5">
                <div>
                  <h3 className="line-clamp-1 text-[14px] font-bold tracking-tight text-[#0F172A] dark:text-white">
                    {tpl.name}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-[11.8px] leading-snug text-zinc-500 dark:text-zinc-400">
                    {tpl.description}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="secondary"
                      className="rounded-md bg-[#F0ECE3] px-2 py-0.5 text-[10.5px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {tpl.tier}
                    </Badge>
                    {tpl.showPhoto && (
                      <span className="text-[10px] font-semibold text-zinc-400">
                        Photo
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10.5px] font-semibold text-[#10B981]">
                    {tpl.atsPassRate}% ATS
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Large Zoomable A4 Preview Dialog */}
      <Dialog
        open={Boolean(previewTemplate)}
        onOpenChange={(open) => {
          if (!open) setPreviewTemplate(null);
        }}
      >
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-hidden border-zinc-200/90 bg-[#FAF9F6] p-0 dark:border-zinc-800 dark:bg-zinc-950">
          {previewTemplate && (
            <>
              <DialogHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-card">
                <div>
                  <DialogTitle className="flex items-center gap-2 text-lg font-bold text-[#0F172A] dark:text-white">
                    {previewTemplate.name}
                    <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#10B981] dark:bg-emerald-950/60">
                      {previewTemplate.atsPassRate}% ATS Pass
                    </span>
                  </DialogTitle>
                  <DialogDescription className="text-xs text-zinc-500">
                    {previewTemplate.description}
                  </DialogDescription>
                </div>

                <div className="flex items-center gap-2 pr-6">
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label="Zoom out"
                    onClick={() =>
                      setZoomPercent((z) => Math.max(70, z - 15))
                    }
                    className="h-8 w-8 cursor-pointer rounded-lg"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </Button>
                  <span className="w-11 text-center font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                    {zoomPercent}%
                  </span>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label="Zoom in"
                    onClick={() =>
                      setZoomPercent((z) => Math.min(130, z + 15))
                    }
                    className="h-8 w-8 cursor-pointer rounded-lg"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </Button>

                  <ShimmerButton
                    size="sm"
                    onClick={() => handleUseTemplate(previewTemplate)}
                    className="ml-2"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Use This Template
                  </ShimmerButton>
                </div>
              </DialogHeader>

              <div className="max-h-[calc(92vh-5.5rem)] overflow-auto p-6">
                <div
                  className="mx-auto overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)] transition-all duration-200"
                  style={{ width: `${Math.round((640 * zoomPercent) / 100)}px` }}
                >
                  <ScaledTemplatePreview
                    templateId={previewTemplate.id}
                    data={resumeData}
                    accentColor={
                      accentOverride ?? previewTemplate.defaultAccentColor
                    }
                    initialScale={(0.8 * zoomPercent) / 100}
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

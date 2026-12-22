"use client";

import { useRef } from "react";
import { cn } from "cn";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, BadgeCheck, Expand } from "lucide-react";
import { usePublicSession } from "@/components/layout/PublicSession";
import { Button } from "@/components/ui/button";
import { getOnboardingRecommendation, useGuestResumeStore } from "@/store/useGuestResumeStore";
import { PERSONA_SEEDS } from "@/types/resume";
import { ATS_XRAY_MEASURED_PASS_IDS } from "./ats-xray-results";
import { GalleryFilters } from "./GalleryFilters";
import { ScaledTemplatePreview } from "./ScaledTemplatePreview";
import { TemplatePreviewDialog } from "./TemplatePreviewDialog";
import {
  GALLERY_ACCENT_SWATCHES,
  TEMPLATE_FILTER_CATEGORIES,
  TEMPLATE_REGISTRY,
  getTemplateFromRegistry,
  type TemplatePresetConfig,
} from "./registry";

const featured = [
  "cobalt-developer-pro",
  "sage-peach-student",
  "harvard-ats-classic",
  "navy-executive-sidebar",
].map(getTemplateFromRegistry);
const backdrops = ["bg-[#d6e4ff]", "bg-[#f9e6ca]", "bg-[#e6e2fc]", "bg-[#c4e7df]"];

// Keep shared links and back/forward navigation in sync without a server round trip.
function updateGallery(changes: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", url);
}

export function TemplateShowcaseGrid({ home = false }: { home?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const trigger = useRef<HTMLButtonElement | null>(null);
  const {
    session: { authenticated },
  } = usePublicSession();
  const draft = useGuestResumeStore();
  const data = home ? PERSONA_SEEDS["fullstack-engineer"] : draft.resumeData;
  const expanded = !home || params.has("category") || params.get("gallery") === "all";
  const category =
    TEMPLATE_FILTER_CATEGORIES.find(
      (name) => name.toLowerCase() === params.get("category")?.toLowerCase()
    ) ?? "All Templates";
  const accent =
    GALLERY_ACCENT_SWATCHES.find((s) => s.hex === params.get("accent"))?.hex ?? null;
  const onAccent = (accent: string | null) => updateGallery({ accent });
  const preview = TEMPLATE_REGISTRY.find((t) => t.id === params.get("template"));
  const recommended =
    !home && params.get("from") === "onboarding"
      ? getTemplateFromRegistry(
          getOnboardingRecommendation(draft.goal, draft.experienceLevel).templateId
        )
      : null;
  const templates = expanded
    ? TEMPLATE_REGISTRY.filter(
        (t) => category === "All Templates" || t.categories.includes(category)
      )
    : featured;

  function applyTemplate(template: TemplatePresetConfig) {
    draft.setTemplateId(template.id);
    draft.setAccentColor(accent ?? template.defaultAccentColor);
    router.push("/editor-preview");
  }

  return (
    <div className="space-y-5">
      {home && (
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[22px] sm:text-[32px]">Choose a template</h2>
          <Button
            variant="link"
            className="px-0"
            onClick={() => updateGallery({ gallery: expanded ? null : "all", category: null })}
            aria-expanded={expanded}
          >
            {expanded ? "Show less" : `See all ${TEMPLATE_REGISTRY.length}`} <ArrowRight />
          </Button>
        </div>
      )}
      {recommended && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent-tint px-5 py-3">
          <div>
            <p className="mb-1 text-xs font-bold text-accent-ink">Step 4 of 4</p>
            Recommended for you · <strong>{recommended.name}</strong>
          </div>
          <Button onClick={() => applyTemplate(recommended)}>Use recommended template</Button>
        </div>
      )}
      {expanded && (
        <GalleryFilters
          category={category}
          onCategory={(category) => updateGallery({ category })}
          accent={accent}
          onAccent={onAccent}
        />
      )}
      <div
        className={cn(
          "grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-5 md:grid-cols-3 lg:grid-cols-4",
          !expanded && "md:max-lg:[&>*:last-child]:hidden"
        )}
      >
        {templates.map((template, index) => (
          <div className="relative min-w-0" key={template.id}>
            <div
              inert
              className={`rounded-2xl px-[12%] py-[10%] ${backdrops[index % backdrops.length]}`}
            >
              <div className="a4-paper-sheet overflow-hidden rounded-sm shadow-[0_4px_16px_#10265029]">
                <ScaledTemplatePreview
                  templateId={template.id}
                  data={data}
                  accentColor={accent ?? template.defaultAccentColor}
                  lazy={index >= 4}
                  inertPreview
                />
              </div>
            </div>
            <button
              type="button"
              aria-label={`Preview ${template.name}`}
              aria-haspopup="dialog"
              className="mt-2 flex min-h-11 w-full items-center justify-between gap-1 text-left text-sm font-bold after:absolute after:inset-0 after:rounded-2xl after:transition-shadow hover:text-accent-ink hover:after:shadow-e2 focus-visible:after:ring-2 focus-visible:after:ring-accent-ink sm:text-base"
              onClick={(event) => {
                trigger.current = event.currentTarget;
                updateGallery({ template: template.id });
              }}
            >
              {template.name}{" "}
              <Expand
                size={16}
                aria-hidden
                className="hidden shrink-0 text-ink-muted sm:block"
              />
            </button>
            {ATS_XRAY_MEASURED_PASS_IDS.has(template.id) && (
              <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-signal">
                <BadgeCheck size={15} aria-hidden /> Clear text order
              </span>
            )}
          </div>
        ))}
      </div>
      {preview && (
        <TemplatePreviewDialog
          key={preview.id}
          template={preview}
          data={data}
          accent={accent}
          onAccent={onAccent}
          signedIn={authenticated}
          onUse={() => applyTemplate(preview)}
          onClose={() => updateGallery({ template: null })}
          restoreFocus={() => trigger.current?.focus({ preventScroll: true })}
        />
      )}
    </div>
  );
}

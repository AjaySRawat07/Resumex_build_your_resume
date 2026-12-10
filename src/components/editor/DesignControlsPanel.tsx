"use client";

import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import { cn } from "cn";
import {
  ALL_RESUME_SECTIONS,
  DEFAULT_RESUME_DESIGN,
  type DesignFontPairing,
  type DesignFontSize,
  type DesignMargins,
  type DesignSpacing,
  type ResumeDesignConfig,
  type ResumeSectionKey,
} from "@/types/resume";
import {
  normalizeSectionOrder,
  reorderByIds,
  reorderByIndex,
} from "@/lib/reorder";
import {
  DragHandleButton,
  SortableItemWrapper,
  SortableListContainer,
} from "@/components/editor/SortablePrimitives";
import { GALLERY_ACCENT_SWATCHES } from "@/components/templates/types";
import { isDefaultDesignConfig } from "@/components/templates/design-tokens";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

const FONT_PAIRINGS: ReadonlyArray<{
  value: DesignFontPairing;
  label: string;
  hint: string;
}> = [
  { value: "template", label: "Template default", hint: "Preset native font" },
  { value: "sans", label: "Modern Sans", hint: "Plus Jakarta / Helvetica" },
  { value: "serif", label: "Classic Serif", hint: "Lora / Times" },
  { value: "editorial", label: "Editorial", hint: "Serif headings + Sans body" },
];

const FONT_SIZES: ReadonlyArray<{ value: DesignFontSize; label: string }> = [
  { value: "compact", label: "Compact" },
  { value: "default", label: "Default" },
  { value: "large", label: "Large" },
];

const SPACINGS: ReadonlyArray<{ value: DesignSpacing; label: string }> = [
  { value: "compact", label: "Compact" },
  { value: "default", label: "Default" },
  { value: "relaxed", label: "Relaxed" },
];

const MARGINS: ReadonlyArray<{ value: DesignMargins; label: string }> = [
  { value: "narrow", label: "Narrow" },
  { value: "default", label: "Default" },
  { value: "wide", label: "Wide" },
];

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: "Professional summary",
  experience: "Work experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
};

interface DesignControlsPanelProps {
  designConfig: ResumeDesignConfig;
  sectionOrder: ResumeSectionKey[];
  accentColor: string;
  templateDefaultAccent: string;
  onChangeDesign: (next: ResumeDesignConfig) => void;
  onReorderSections: (nextOrder: ResumeSectionKey[]) => void;
  onChangeAccent: (hex: string) => void;
  onResetAll: () => void;
}

export function DesignControlsPanel({
  designConfig,
  sectionOrder,
  accentColor,
  templateDefaultAccent,
  onChangeDesign,
  onReorderSections,
  onChangeAccent,
  onResetAll,
}: DesignControlsPanelProps) {
  const orderedSections = normalizeSectionOrder(sectionOrder);
  const isAllDefault =
    isDefaultDesignConfig(designConfig) &&
    accentColor.toUpperCase() === templateDefaultAccent.toUpperCase();

  const hiddenSet = new Set(designConfig.hiddenSections);
  const allSectionsHidden = hiddenSet.size >= ALL_RESUME_SECTIONS.length;

  const toggleSection = (key: ResumeSectionKey, visible: boolean) => {
    const nextHidden = visible
      ? designConfig.hiddenSections.filter((s) => s !== key)
      : Array.from(new Set([...designConfig.hiddenSections, key]));
    onChangeDesign({
      ...designConfig,
      hiddenSections: nextHidden,
    });
  };

  return (
    <div className="space-y-5">
      <Card elevation="1">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 border-b border-hairline pb-3.5">
          <div>
            <CardTitle>Design &amp; layout</CardTitle>
            <CardDescription className="mt-0.5">
              Changes apply live to both the A4 preview and exported vector PDF.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={isAllDefault}
            onClick={onResetAll}
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset defaults
          </Button>
        </CardHeader>

        <CardContent className="space-y-5 pt-4">
          {/* Font Pairing */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-ink">
              Font pairing
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {FONT_PAIRINGS.map((opt) => {
                const selected = designConfig.fontPairing === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      onChangeDesign({
                        ...designConfig,
                        fontPairing: opt.value,
                      })
                    }
                    className={cn(
                      "flex cursor-pointer flex-col items-start rounded-md border px-3 py-2 text-left transition-colors",
                      selected
                        ? "border-accent-ink bg-accent-tint text-accent-ink"
                        : "border-hairline bg-surface text-ink hover:bg-surface-subtle"
                    )}
                  >
                    <span className="text-xs font-semibold">{opt.label}</span>
                    <span className="text-[11px] text-ink-muted">
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Font Size, Spacing & Margins */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-ink">
                Font size
              </legend>
              <div className="grid grid-cols-3 gap-1 rounded-md border border-hairline bg-canvas p-1">
                {FONT_SIZES.map((opt) => {
                  const selected = designConfig.fontSize === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onChangeDesign({ ...designConfig, fontSize: opt.value })
                      }
                      className={cn(
                        "cursor-pointer rounded-[var(--radius-xs)] px-1.5 py-1.5 text-[11px] font-semibold transition-colors",
                        selected
                          ? "bg-surface text-accent-ink shadow-e0"
                          : "text-ink-muted hover:text-ink"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-ink">
                Spacing
              </legend>
              <div className="grid grid-cols-3 gap-1 rounded-md border border-hairline bg-canvas p-1">
                {SPACINGS.map((opt) => {
                  const selected = designConfig.spacing === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onChangeDesign({ ...designConfig, spacing: opt.value })
                      }
                      className={cn(
                        "cursor-pointer rounded-[var(--radius-xs)] px-1.5 py-1.5 text-[11px] font-semibold transition-colors",
                        selected
                          ? "bg-surface text-accent-ink shadow-e0"
                          : "text-ink-muted hover:text-ink"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-ink">
                Page margins
              </legend>
              <div className="grid grid-cols-3 gap-1 rounded-md border border-hairline bg-canvas p-1">
                {MARGINS.map((opt) => {
                  const selected = designConfig.margins === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onChangeDesign({ ...designConfig, margins: opt.value })
                      }
                      className={cn(
                        "cursor-pointer rounded-[var(--radius-xs)] px-1.5 py-1.5 text-[11px] font-semibold transition-colors",
                        selected
                          ? "bg-surface text-accent-ink shadow-e0"
                          : "text-ink-muted hover:text-ink"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {/* Accent Color */}
          <fieldset className="space-y-2.5 border-t border-hairline pt-4">
            <legend className="text-xs font-semibold text-ink">
              Accent ink
            </legend>
            <div className="flex flex-wrap items-center gap-2.5">
              {GALLERY_ACCENT_SWATCHES.map((sw) => {
                const active =
                  accentColor.toUpperCase() === sw.hex.toUpperCase();
                return (
                  <button
                    key={sw.id}
                    type="button"
                    aria-label={`Set accent ink to ${sw.label}`}
                    aria-pressed={active}
                    onClick={() => onChangeAccent(sw.hex)}
                    className={cn(
                      "h-7 w-7 cursor-pointer rounded-full border border-hairline transition-transform hover:scale-110",
                      active &&
                        "ring-2 ring-accent-ink ring-offset-2 ring-offset-surface"
                    )}
                    style={{ backgroundColor: sw.hex }}
                  />
                );
              })}

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-hairline bg-canvas px-2.5 py-1 text-xs font-medium text-ink">
                <input
                  type="color"
                  aria-label="Pick custom accent color"
                  value={/^#[0-9A-Fa-f]{6}$/.test(accentColor) ? accentColor : "#1E40AF"}
                  onChange={(e) => onChangeAccent(e.target.value)}
                  className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px] uppercase text-ink-muted">
                  {accentColor}
                </span>
              </label>
            </div>
          </fieldset>
        </CardContent>
      </Card>

      {/* Section Order (DnD + Keyboard) & Visibility */}
      <Card elevation="1">
        <CardHeader className="border-b border-hairline pb-3">
          <CardTitle>Section order &amp; visibility</CardTitle>
          <CardDescription>
            Drag sections (or use Space + Arrow keys) to reorder your A4 layout,
            or toggle any section off without deleting its content.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 pt-4">
          {allSectionsHidden && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-warn/35 bg-warn-tint px-3 py-2 text-xs text-warn"
            >
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                All resume sections are hidden. Re-enable at least one section
                before exporting your PDF.
              </span>
            </div>
          )}

          <SortableListContainer
            ids={orderedSections}
            ariaLabel="Resume sections"
            onReorder={(activeId, overId) =>
              onReorderSections(
                reorderByIds(orderedSections, (k) => k, activeId, overId)
              )
            }
          >
            <div className="space-y-2">
              {orderedSections.map((key, idx) => {
                const isVisible = !hiddenSet.has(key);
                const switchId = `design-vis-${key}`;
                return (
                  <SortableItemWrapper key={key} id={key}>
                    {({ attributes, listeners }) => (
                      <div className="flex items-center justify-between gap-2 rounded-md border border-hairline bg-canvas px-2 py-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <DragHandleButton
                            attributes={attributes}
                            listeners={listeners}
                            label={`Reorder ${SECTION_LABELS[key]}`}
                          />
                          <label
                            htmlFor={switchId}
                            className="flex min-w-0 cursor-pointer items-center gap-2 text-xs font-medium text-ink"
                          >
                            {isVisible ? (
                              <Eye
                                className="h-3.5 w-3.5 shrink-0 text-signal"
                                aria-hidden="true"
                              />
                            ) : (
                              <EyeOff
                                className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">
                              {SECTION_LABELS[key]}
                            </span>
                          </label>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Move ${SECTION_LABELS[key]} up`}
                            disabled={idx === 0}
                            onClick={() =>
                              onReorderSections(
                                reorderByIndex(orderedSections, idx, idx - 1)
                              )
                            }
                          >
                            <ArrowUp className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Move ${SECTION_LABELS[key]} down`}
                            disabled={idx === orderedSections.length - 1}
                            onClick={() =>
                              onReorderSections(
                                reorderByIndex(orderedSections, idx, idx + 1)
                              )
                            }
                          >
                            <ArrowDown className="h-3 w-3" />
                          </Button>
                          <Switch
                            id={switchId}
                            checked={isVisible}
                            onCheckedChange={(checked) =>
                              toggleSection(key, checked)
                            }
                          />
                        </div>
                      </div>
                    )}
                  </SortableItemWrapper>
                );
              })}
            </div>
          </SortableListContainer>

          {designConfig.hiddenSections.length > 0 && (
            <div className="pt-1">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() =>
                  onChangeDesign({
                    ...designConfig,
                    hiddenSections: DEFAULT_RESUME_DESIGN.hiddenSections,
                  })
                }
              >
                Show all sections
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

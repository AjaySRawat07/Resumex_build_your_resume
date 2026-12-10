import {
  DEFAULT_RESUME_DESIGN,
  type ResumeData,
  type ResumeDesignConfig,
  type ResumeSectionKey,
} from "@/types/resume";
import type { TemplatePresetConfig } from "./types";

export interface ResolvedDesignMetrics {
  fontPairing: ResumeDesignConfig["fontPairing"];
  fontSize: ResumeDesignConfig["fontSize"];
  spacing: ResumeDesignConfig["spacing"];
  margins: ResumeDesignConfig["margins"];
  hiddenSections: ResumeSectionKey[];
  isDefaultVisual: boolean;
  fontScale: number;
  spacingScale: number;
  lineHeightDelta: number;
  marginScale: number;
  pdfBodyRegular: "Helvetica" | "Times-Roman";
  pdfBodyBold: "Helvetica-Bold" | "Times-Bold";
  pdfHeadingBold: "Helvetica-Bold" | "Times-Bold";
}

export function isDefaultDesignConfig(
  design?: Partial<ResumeDesignConfig> | null
): boolean {
  if (!design) return true;
  return (
    (design.fontPairing ?? "template") === "template" &&
    (design.fontSize ?? "default") === "default" &&
    (design.spacing ?? "default") === "default" &&
    (design.margins ?? "default") === "default" &&
    (design.hiddenSections?.length ?? 0) === 0
  );
}

/**
 * Returns a ResumeData view with any hidden sections cleanly removed so all 8
 * HTML engines and all 8 PDF layouts honor section visibility identically.
 * Returns `data` untouched when no sections are hidden.
 */
export function filterResumeDataForDesign(
  data: ResumeData,
  design?: Partial<ResumeDesignConfig> | null
): ResumeData {
  const hidden = design?.hiddenSections;
  if (!hidden || hidden.length === 0) return data;

  const hiddenSet = new Set<ResumeSectionKey>(hidden);
  return {
    ...data,
    summary: hiddenSet.has("summary") ? "" : data.summary,
    experience: hiddenSet.has("experience") ? [] : data.experience,
    projects: hiddenSet.has("projects") ? [] : data.projects,
    education: hiddenSet.has("education") ? [] : data.education,
    skills: hiddenSet.has("skills") ? [] : data.skills,
    sectionOrder: data.sectionOrder.filter((key) => !hiddenSet.has(key)),
  };
}

/**
 * Derives exact parallel HTML and PDF metrics from a template preset +
 * per-resume `ResumeDesignConfig`. When every setting is `"default"` / `"template"`,
 * all multipliers resolve to `1` and deltas to `0`, preserving exact baseline output.
 */
export function resolveDesignMetrics(
  preset: TemplatePresetConfig,
  design?: Partial<ResumeDesignConfig> | null
): ResolvedDesignMetrics {
  const fontPairing = design?.fontPairing ?? DEFAULT_RESUME_DESIGN.fontPairing;
  const fontSize = design?.fontSize ?? DEFAULT_RESUME_DESIGN.fontSize;
  const spacing = design?.spacing ?? DEFAULT_RESUME_DESIGN.spacing;
  const margins = design?.margins ?? DEFAULT_RESUME_DESIGN.margins;
  const hiddenSections = design?.hiddenSections ?? [];

  const fontScale =
    fontSize === "compact" ? 0.91 : fontSize === "large" ? 1.09 : 1;
  const spacingScale =
    spacing === "compact" ? 0.78 : spacing === "relaxed" ? 1.24 : 1;
  const lineHeightDelta =
    spacing === "compact" ? -0.1 : spacing === "relaxed" ? 0.14 : 0;
  const marginScale =
    margins === "narrow" ? 0.72 : margins === "wide" ? 1.28 : 1;

  const presetIsSerif = preset.typography === "serif";
  let pdfBodyRegular: "Helvetica" | "Times-Roman" = presetIsSerif
    ? "Times-Roman"
    : "Helvetica";
  let pdfBodyBold: "Helvetica-Bold" | "Times-Bold" = presetIsSerif
    ? "Times-Bold"
    : "Helvetica-Bold";
  let pdfHeadingBold: "Helvetica-Bold" | "Times-Bold" = pdfBodyBold;

  if (fontPairing === "sans") {
    pdfBodyRegular = "Helvetica";
    pdfBodyBold = "Helvetica-Bold";
    pdfHeadingBold = "Helvetica-Bold";
  } else if (fontPairing === "serif") {
    pdfBodyRegular = "Times-Roman";
    pdfBodyBold = "Times-Bold";
    pdfHeadingBold = "Times-Bold";
  } else if (fontPairing === "editorial") {
    pdfBodyRegular = "Helvetica";
    pdfBodyBold = "Helvetica-Bold";
    pdfHeadingBold = "Times-Bold";
  }

  const isDefaultVisual =
    fontPairing === "template" &&
    fontSize === "default" &&
    spacing === "default" &&
    margins === "default";

  return {
    fontPairing,
    fontSize,
    spacing,
    margins,
    hiddenSections,
    isDefaultVisual,
    fontScale,
    spacingScale,
    lineHeightDelta,
    marginScale,
    pdfBodyRegular,
    pdfBodyBold,
    pdfHeadingBold,
  };
}

import type { ResumeData } from "@/types/resume";

export type TemplateLayoutEngineId =
  | "SingleClassicEngine"
  | "LeftSidebarEngine"
  | "TopBannerDualEngine"
  | "SplitTimelineEngine"
  | "ColorBlockSplitEngine"
  | "DeveloperCompactEngine"
  | "InfographicCleanEngine"
  | "FramedHeaderBoxEngine";

export type TemplateGalleryCategory =
  | "All Templates"
  | "Trending"
  | "ATS Simple"
  | "Minimalist"
  | "Modern"
  | "Photo CV"
  | "Tech & FAANG"
  | "Student"
  | "Corporate"
  | "Executive"
  | "Creative"
  | "Colorful";

export interface TemplateBadge {
  label: string;
  tone: "emerald" | "indigo" | "amber";
}

export interface TemplatePalette {
  primary: string;
  secondary: string;
  sidebarBg: string;
  headerBg: string;
  text: string;
  sidebarText?: string;
  headerText?: string;
  mainBg?: string;
}

export interface TemplatePresetConfig {
  id: string;
  name: string;
  description: string;
  layoutEngine: TemplateLayoutEngineId;
  palette: TemplatePalette;
  typography: "sans" | "serif" | "mono";
  showPhoto: boolean;
  showSkillBars: boolean;
  showTimeline: boolean;
  badges: TemplateBadge[];
  categories: Exclude<TemplateGalleryCategory, "All Templates">[];
  tier: "Free" | "Pro";
  atsPassRate: number;
  defaultAccentColor: string;
}

export interface EngineRenderProps {
  data: ResumeData;
  preset: TemplatePresetConfig;
  palette: TemplatePalette;
}

export const TEMPLATE_FILTER_CATEGORIES: TemplateGalleryCategory[] = [
  "All Templates",
  "Trending",
  "ATS Simple",
  "Minimalist",
  "Modern",
  "Photo CV",
  "Tech & FAANG",
  "Student",
  "Corporate",
  "Executive",
  "Creative",
  "Colorful",
];

export const GALLERY_ACCENT_SWATCHES = [
  { id: "midnight", label: "Midnight", hex: "#0F172A" },
  { id: "indigo", label: "Electric Indigo", hex: "#4F46E5" },
  { id: "cobalt", label: "Cobalt Blue", hex: "#2563EB" },
  { id: "emerald", label: "Emerald", hex: "#059669" },
  { id: "plum", label: "Deep Plum", hex: "#6B2D5C" },
  { id: "terracotta", label: "Terracotta", hex: "#B45309" },
] as const;

/**
 * Maps Phase 2–5 legacy template IDs to Phase 6 presets so existing
 * user records and local drafts keep rendering without migration errors.
 */
export const LEGACY_TEMPLATE_ID_ALIASES: Record<string, string> = {
  "harvard-ats": "harvard-ats-classic",
  "silicon-tech": "cobalt-developer-pro",
  "modern-minimal": "modern-slate-photo",
  "executive-dual": "charcoal-dark-sidebar",
  "combination-hybrid": "bw-infographic-bars",
  "fresher-campus-impact": "sage-peach-student",
};

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

/**
 * Resolves the preset's palette cleanly, honoring an explicit accent override
 * while keeping dark/light contrasting surfaces readable.
 */
export function resolveEffectivePalette(
  preset: TemplatePresetConfig,
  accentOverride?: string | null
): TemplatePalette {
  const validOverride =
    accentOverride && HEX_COLOR_RE.test(accentOverride) ? accentOverride : null;

  if (!validOverride || validOverride.toUpperCase() === preset.defaultAccentColor.toUpperCase()) {
    return preset.palette;
  }

  return {
    ...preset.palette,
    primary: validOverride,
  };
}

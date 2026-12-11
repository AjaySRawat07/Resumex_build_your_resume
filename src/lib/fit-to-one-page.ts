import {
  filterResumeDataForDesign,
  resolveDesignMetrics,
} from "@/components/templates/design-tokens";
import { getTemplateFromRegistry } from "@/components/templates/registry";
import {
  analyzeLiveKeywords,
  tokenizeHighlightedText,
} from "@/lib/keyword-highlight";
import type {
  DesignFontSize,
  DesignMargins,
  DesignSpacing,
  ResumeData,
  ResumeDesignConfig,
  ResumeSectionKey,
} from "@/types/resume";

export const MAX_FIT_ATTEMPTS = 6;

/**
 * Readable safety floor for automated Fit to One Page tuning.
 * Never shrinks font size below `compact` (0.91x -> ~8.0pt bullets),
 * spacing below `compact` (0.78x), or margins below `narrow` (0.72x).
 */
export const SAFE_READABLE_FLOOR: Pick<
  ResumeDesignConfig,
  "spacing" | "margins" | "fontSize"
> = {
  spacing: "compact",
  margins: "narrow",
  fontSize: "compact",
};

export interface FitCandidate {
  attempt: number;
  label: string;
  design: ResumeDesignConfig;
}

export interface FitAttemptRecord {
  attempt: number;
  label: string;
  design: ResumeDesignConfig;
  pageCount: number;
}

export interface FitProgressUpdate {
  attempt: number;
  totalAttempts: number;
  label: string;
}

export interface FitToOnePageResult {
  status: "already_one_page" | "fitted" | "needs_trim";
  initialPageCount: number;
  finalPageCount: number;
  attempts: FitAttemptRecord[];
  recommendedDesign: ResumeDesignConfig;
  trimSuggestions: BulletTrimSuggestion[];
}

export interface BulletTrimSuggestion {
  id: string;
  section: "experience" | "projects";
  itemId: string;
  bulletIndex: number;
  entryTitle: string;
  text: string;
  jdKeywordHits: number;
  hasMetric: boolean;
  isLastBulletInEntry: boolean;
  reasons: string[];
  estimatedLinesSaved: number;
  /** Lower score means lower relevance/impact for the target JD (higher priority to trim). */
  keepScore: number;
}

const SPACING_RANK: Record<DesignSpacing, number> = {
  relaxed: 2,
  default: 1,
  compact: 0,
};

const MARGINS_RANK: Record<DesignMargins, number> = {
  wide: 2,
  default: 1,
  narrow: 0,
};

const FONT_SIZE_RANK: Record<DesignFontSize, number> = {
  large: 2,
  default: 1,
  compact: 0,
};

function designTupleKey(
  d: Pick<ResumeDesignConfig, "spacing" | "margins" | "fontSize">
): string {
  return `${d.spacing}|${d.margins}|${d.fontSize}`;
}

export function isAtSafeReadableFloor(
  design: Pick<ResumeDesignConfig, "spacing" | "margins" | "fontSize">
): boolean {
  return (
    design.spacing === SAFE_READABLE_FLOOR.spacing &&
    design.margins === SAFE_READABLE_FLOOR.margins &&
    design.fontSize === SAFE_READABLE_FLOOR.fontSize
  );
}

export function describeDesignChanges(
  before: Pick<ResumeDesignConfig, "spacing" | "margins" | "fontSize">,
  after: Pick<ResumeDesignConfig, "spacing" | "margins" | "fontSize">
): string[] {
  const changes: string[] = [];
  if (before.spacing !== after.spacing) {
    changes.push(`Spacing: ${before.spacing} → ${after.spacing}`);
  }
  if (before.margins !== after.margins) {
    changes.push(`Margins: ${before.margins} → ${after.margins}`);
  }
  if (before.fontSize !== after.fontSize) {
    changes.push(`Font size: ${before.fontSize} → ${after.fontSize}`);
  }
  return changes;
}

/**
 * Builds an ordered list of up to `MAX_FIT_ATTEMPTS` (6) safe layout candidates.
 * Always starts with the current layout (Attempt 1) and progressively tightens
 * spacing -> margins -> fontSize without ever going below readable limits.
 */
export function buildFitCandidates(
  currentDesign: ResumeDesignConfig
): FitCandidate[] {
  const seen = new Set<string>();
  const raw: Array<{
    label: string;
    spacing: DesignSpacing;
    margins: DesignMargins;
    fontSize: DesignFontSize;
  }> = [];

  const pushIfNew = (
    label: string,
    spacing: DesignSpacing,
    margins: DesignMargins,
    fontSize: DesignFontSize
  ) => {
    const key = designTupleKey({ spacing, margins, fontSize });
    if (seen.has(key)) return;
    seen.add(key);
    raw.push({ label, spacing, margins, fontSize });
  };

  // Attempt 1: verify current layout first before changing anything
  pushIfNew(
    "Current layout",
    currentDesign.spacing,
    currentDesign.margins,
    currentDesign.fontSize
  );

  const curSpRank = SPACING_RANK[currentDesign.spacing];
  const curMgRank = MARGINS_RANK[currentDesign.margins];
  const curFsRank = FONT_SIZE_RANK[currentDesign.fontSize];

  // Step down from loose settings first, preferring spacing & margins over shrinking font
  if (curSpRank > 1) {
    pushIfNew(
      "Standard spacing",
      "default",
      currentDesign.margins,
      currentDesign.fontSize
    );
  }
  if (curSpRank > 0) {
    pushIfNew(
      "Compact spacing",
      "compact",
      currentDesign.margins,
      currentDesign.fontSize
    );
  }
  if (curMgRank > 1) {
    pushIfNew(
      "Compact spacing + standard margins",
      "compact",
      "default",
      currentDesign.fontSize
    );
  }
  if (curMgRank > 0) {
    pushIfNew(
      "Compact spacing + narrow margins",
      "compact",
      "narrow",
      currentDesign.fontSize
    );
  }
  if (curFsRank > 1) {
    pushIfNew(
      "Compact spacing + narrow margins + standard font",
      "compact",
      "narrow",
      "default"
    );
  }
  if (curFsRank > 0) {
    pushIfNew(
      "Readable minimum (compact spacing, narrow margins, compact font)",
      SAFE_READABLE_FLOOR.spacing,
      SAFE_READABLE_FLOOR.margins,
      SAFE_READABLE_FLOOR.fontSize
    );
  }

  // Strictly enforce at most MAX_FIT_ATTEMPTS (6), always retaining Attempt 1 and the safe floor
  let bounded = raw;
  if (bounded.length > MAX_FIT_ATTEMPTS) {
    bounded = [
      ...bounded.slice(0, MAX_FIT_ATTEMPTS - 1),
      bounded[bounded.length - 1],
    ];
  }

  return bounded.map((entry, idx) => ({
    attempt: idx + 1,
    label: entry.label,
    design: {
      ...currentDesign,
      spacing: entry.spacing,
      margins: entry.margins,
      fontSize: entry.fontSize,
    },
  }));
}

/**
 * Fast, deterministic content + design page count estimate for the live indicator.
 * Used as a quick approximation until the real exported PDF is measured.
 */
export function estimateResumePageCount(
  data: ResumeData,
  designConfig?: Partial<ResumeDesignConfig> | null,
  templateId = "white-minimalist-timeline"
): number {
  const preset = getTemplateFromRegistry(templateId);
  const filtered = filterResumeDataForDesign(data, designConfig);
  const metrics = resolveDesignMetrics(preset, designConfig);

  // Base usable height of an A4 sheet (~1123px minus vertical margins)
  const verticalMarginPx = Math.round(80 * metrics.marginScale);
  const usablePageHeight = Math.max(820, 1123 - verticalMarginPx);

  const isTwoColumn =
    preset.layoutEngine === "LeftSidebarEngine" ||
    preset.layoutEngine === "TopBannerDualEngine" ||
    preset.layoutEngine === "SplitTimelineEngine" ||
    preset.layoutEngine === "ColorBlockSplitEngine" ||
    preset.layoutEngine === "FramedHeaderBoxEngine";

  const charsPerLine = isTwoColumn ? 62 : 94;
  const linePx = (17.5 + metrics.lineHeightDelta * 10) * metrics.fontScale;
  const sectionGapPx = 22 * metrics.spacingScale;

  let mainColumnPx = 115 * metrics.fontScale; // header

  if (filtered.summary.trim()) {
    const lines = Math.max(1, Math.ceil(filtered.summary.trim().length / charsPerLine));
    mainColumnPx += sectionGapPx + 24 + lines * linePx;
  }

  if (filtered.experience.length > 0) {
    mainColumnPx += sectionGapPx + 24;
    for (const exp of filtered.experience) {
      mainColumnPx += 36 * metrics.spacingScale;
      for (const bullet of exp.bullets) {
        const clean = bullet.trim();
        if (!clean) continue;
        const lines = Math.max(1, Math.ceil(clean.length / (charsPerLine - 4)));
        mainColumnPx += lines * linePx + 4 * metrics.spacingScale;
      }
    }
  }

  if (filtered.projects.length > 0) {
    mainColumnPx += sectionGapPx + 24;
    for (const proj of filtered.projects) {
      mainColumnPx += 32 * metrics.spacingScale;
      for (const bullet of proj.bullets) {
        const clean = bullet.trim();
        if (!clean) continue;
        const lines = Math.max(1, Math.ceil(clean.length / (charsPerLine - 4)));
        mainColumnPx += lines * linePx + 4 * metrics.spacingScale;
      }
    }
  }

  // In single-column layouts, skills & education sit in the same flow;
  // in two-column layouts, they mostly sit in the sidebar.
  let secondaryPx = 120 * metrics.fontScale;
  if (filtered.skills.length > 0) {
    const skillBlock =
      sectionGapPx +
      24 +
      filtered.skills.length * (24 * metrics.spacingScale) +
      filtered.skills.reduce((acc, g) => acc + g.items.length * 4, 0) *
        metrics.fontScale;
    if (isTwoColumn) secondaryPx += skillBlock;
    else mainColumnPx += skillBlock;
  }

  if (filtered.education.length > 0) {
    const eduBlock =
      sectionGapPx + 24 + filtered.education.length * (44 * metrics.spacingScale);
    if (isTwoColumn) secondaryPx += eduBlock;
    else mainColumnPx += eduBlock;
  }

  const effectiveHeight = Math.max(mainColumnPx, secondaryPx);
  return Math.max(1, Math.ceil(effectiveHeight / usablePageHeight));
}

const PASSIVE_OPENER_RE =
  /^(worked on|helped|responsible for|assisted with|handled|made|did|duties included|participated in|involved in)\b/i;
const METRIC_RE =
  /(\$\s*\d|\d+(?:[.,]\d+)?(?:\s*%|\+|x\b|k\b|m\b|b\b|ms\b|s\b|\s+(?:users?|clients?|customers?|hours?|days?|weeks?|months?|engineers?|teams?|apps?|services?|endpoints?|requests?|records?|accounts?|pipelines?|portals?)))/i;

/**
 * Ranks experience and project bullets from lowest value to highest value for
 * the target job description so the user can choose which bullets to trim when
 * even the safe readable minimum still overflows 1 PDF page.
 */
export function rankBulletsToTrim(
  data: ResumeData,
  jobDescription: string,
  options?: {
    maxSuggestions?: number;
    hiddenSections?: readonly ResumeSectionKey[];
  }
): BulletTrimSuggestion[] {
  const maxSuggestions = options?.maxSuggestions ?? 6;
  const hiddenSet = new Set<ResumeSectionKey>(options?.hiddenSections ?? []);
  const jdSummary = analyzeLiveKeywords(data, jobDescription);
  const allJdTerms = Array.from(
    new Set([...jdSummary.matched, ...jdSummary.missing])
  );
  const hasJd = jdSummary.hasJobDescription && allJdTerms.length > 0;

  const suggestions: BulletTrimSuggestion[] = [];

  if (!hiddenSet.has("experience")) {
    data.experience.forEach((exp, expIdx) => {
      const nonEmptyCount = exp.bullets.filter((b) => b.trim().length > 0).length;
      const entryTitle = [exp.role, exp.company].filter(Boolean).join(" — ") || `Experience #${expIdx + 1}`;

      exp.bullets.forEach((rawBullet, bulletIndex) => {
        const text = rawBullet.trim();
        if (!text) return;

        const segments = hasJd ? tokenizeHighlightedText(text, allJdTerms) : [];
        const uniqueHits = new Set(
          segments.filter((s) => s.highlighted).map((s) => s.text.toLowerCase())
        );
        const jdKeywordHits = uniqueHits.size;
        const hasMetric = METRIC_RE.test(text);
        const isPassive = PASSIVE_OPENER_RE.test(text);
        const isLastBulletInEntry = nonEmptyCount <= 1;
        const estimatedLinesSaved = text.length >= 145 ? 3 : text.length >= 82 ? 2 : 1;

        let keepScore = 0;
        const reasons: string[] = [];

        if (hasJd) {
          if (jdKeywordHits > 0) {
            keepScore += 32 + Math.min(jdKeywordHits - 1, 3) * 14;
          } else {
            reasons.push("No JD keyword match");
          }
        }

        if (hasMetric) {
          keepScore += 20;
        } else {
          reasons.push("No quantified metric");
        }

        if (isPassive) {
          keepScore -= 14;
          reasons.push("Passive phrasing");
        }

        // Protect most recent role slightly more than older roles
        if (expIdx === 0) {
          keepScore += 14;
        } else if (expIdx === 1) {
          keepScore += 5;
          reasons.push("Earlier role");
        } else {
          reasons.push("Older role");
        }

        // Protect the sole remaining bullet of an entry
        if (isLastBulletInEntry) {
          keepScore += 18;
        }

        // Longer wrapping bullets free up more vertical space
        if (estimatedLinesSaved >= 3) {
          keepScore -= 5;
          reasons.push("Long 3-line bullet");
        } else if (estimatedLinesSaved === 2) {
          keepScore -= 2;
        }

        if (reasons.length === 0) {
          reasons.push(
            bulletIndex >= 2
              ? "Lower-priority bullet in role"
              : "Lowest relative impact"
          );
        }

        suggestions.push({
          id: `exp:${exp.id}:${bulletIndex}`,
          section: "experience",
          itemId: exp.id,
          bulletIndex,
          entryTitle,
          text,
          jdKeywordHits,
          hasMetric,
          isLastBulletInEntry,
          reasons: reasons.slice(0, 3),
          estimatedLinesSaved,
          keepScore,
        });
      });
    });
  }

  if (!hiddenSet.has("projects")) {
    data.projects.forEach((proj, projIdx) => {
      const nonEmptyCount = proj.bullets.filter((b) => b.trim().length > 0).length;
      const entryTitle = proj.name || `Project #${projIdx + 1}`;

      proj.bullets.forEach((rawBullet, bulletIndex) => {
        const text = rawBullet.trim();
        if (!text) return;

        const segments = hasJd ? tokenizeHighlightedText(text, allJdTerms) : [];
        const uniqueHits = new Set(
          segments.filter((s) => s.highlighted).map((s) => s.text.toLowerCase())
        );
        const jdKeywordHits = uniqueHits.size;
        const hasMetric = METRIC_RE.test(text);
        const isPassive = PASSIVE_OPENER_RE.test(text);
        const isLastBulletInEntry = nonEmptyCount <= 1;
        const estimatedLinesSaved = text.length >= 145 ? 3 : text.length >= 82 ? 2 : 1;

        let keepScore = 4; // Projects rank slightly below primary recent work experience
        const reasons: string[] = [];

        if (hasJd) {
          if (jdKeywordHits > 0) {
            keepScore += 30 + Math.min(jdKeywordHits - 1, 3) * 14;
          } else {
            reasons.push("No JD keyword match");
          }
        }

        if (hasMetric) {
          keepScore += 18;
        } else {
          reasons.push("No quantified metric");
        }

        if (isPassive) {
          keepScore -= 14;
          reasons.push("Passive phrasing");
        }

        if (isLastBulletInEntry) {
          keepScore += 16;
        }

        if (estimatedLinesSaved >= 3) {
          keepScore -= 5;
          reasons.push("Long 3-line bullet");
        } else if (estimatedLinesSaved === 2) {
          keepScore -= 2;
        }

        if (reasons.length === 0) {
          reasons.push("Project bullet");
        }

        suggestions.push({
          id: `proj:${proj.id}:${bulletIndex}`,
          section: "projects",
          itemId: proj.id,
          bulletIndex,
          entryTitle,
          text,
          jdKeywordHits,
          hasMetric,
          isLastBulletInEntry,
          reasons: reasons.slice(0, 3),
          estimatedLinesSaved,
          keepScore,
        });
      });
    });
  }

  return suggestions
    .sort((a, b) => {
      if (a.keepScore !== b.keepScore) return a.keepScore - b.keepScore;
      if (a.estimatedLinesSaved !== b.estimatedLinesSaved) {
        return b.estimatedLinesSaved - a.estimatedLinesSaved;
      }
      return b.bulletIndex - a.bulletIndex;
    })
    .slice(0, maxSuggestions);
}

/**
 * Pure immutable helper removing user-accepted bullet suggestions from `ResumeData`.
 */
export function applyBulletTrims(
  data: ResumeData,
  selectedIds: ReadonlySet<string>
): ResumeData {
  if (selectedIds.size === 0) return data;

  return {
    ...data,
    experience: data.experience.map((exp) => ({
      ...exp,
      bullets: exp.bullets.filter(
        (_b, bulletIdx) => !selectedIds.has(`exp:${exp.id}:${bulletIdx}`)
      ),
    })),
    projects: data.projects.map((proj) => ({
      ...proj,
      bullets: proj.bullets.filter(
        (_b, bulletIdx) => !selectedIds.has(`proj:${proj.id}:${bulletIdx}`)
      ),
    })),
  };
}

/**
 * Executes the real PDF Fit-to-One-Page ladder (at most `MAX_FIT_ATTEMPTS = 6`
 * attempts), stopping immediately once `pageCount <= 1` or returning ranked
 * bullet trim suggestions when the readable safety floor still overflows.
 */
export async function executeFitToOnePagePlan(params: {
  data: ResumeData;
  designConfig: ResumeDesignConfig;
  jobDescription: string;
  measurePageCount: (design: ResumeDesignConfig) => Promise<number>;
  onProgress?: (update: FitProgressUpdate) => void;
  signal?: AbortSignal;
}): Promise<FitToOnePageResult> {
  const candidates = buildFitCandidates(params.designConfig);
  const attempts: FitAttemptRecord[] = [];

  for (const candidate of candidates) {
    if (params.signal?.aborted) {
      throw new Error("Fit to one page cancelled.");
    }

    params.onProgress?.({
      attempt: candidate.attempt,
      totalAttempts: candidates.length,
      label: candidate.label,
    });

    const pageCount = await params.measurePageCount(candidate.design);
    attempts.push({
      attempt: candidate.attempt,
      label: candidate.label,
      design: candidate.design,
      pageCount,
    });

    if (pageCount <= 1) {
      return {
        status: candidate.attempt === 1 ? "already_one_page" : "fitted",
        initialPageCount: attempts[0].pageCount,
        finalPageCount: pageCount,
        attempts,
        recommendedDesign: candidate.design,
        trimSuggestions: [],
      };
    }
  }

  const lastAttempt = attempts[attempts.length - 1];
  return {
    status: "needs_trim",
    initialPageCount: attempts[0]?.pageCount ?? 2,
    finalPageCount: lastAttempt?.pageCount ?? 2,
    attempts,
    recommendedDesign: lastAttempt?.design ?? params.designConfig,
    trimSuggestions: rankBulletsToTrim(params.data, params.jobDescription, {
      hiddenSections: params.designConfig.hiddenSections,
    }),
  };
}

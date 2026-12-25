import type { DeterministicAtsBreakdown } from "@/server/ai/ats-scorer";

export const RULE_WEIGHT = 60;
export const MISSING_KEYWORDS_TIP = "Add missing skills only if you’ve used them in a job or project.";
export const checks = [
  [
    "keywordMatch",
    "Target job and keywords",
    38,
    "Share of job terms found, including aliases and related word forms.",
  ],
  [
    "impactScore",
    "Achievements and language",
    27,
    "60% measurable results and 40% strong action verbs.",
  ],
  [
    "sectionCompleteness",
    "Background and expertise",
    12,
    "Summary (20), experience (30), skills (20), education (15) and projects (15).",
  ],
  [
    "formattingSafety",
    "ATS readability",
    10,
    "Long or empty bullets, missing dates and embedded image data.",
  ],
  [
    "lengthDensity",
    "Length and focus",
    7,
    "Word count, with full credit for 280–850 words.",
  ],
  [
    "contactInfo",
    "Contact and profile",
    6,
    "Name (25), role (15), email (25), phone or location (15) and professional links (20).",
  ],
] as const;

export type ScoreDetails = {
  deterministicScore: number;
  semanticScore?: number;
  breakdown: DeterministicAtsBreakdown;
  targeted?: boolean;
};

export function ruleValues(b: DeterministicAtsBreakdown) {
  return {
    ...b,
    impactScore: Math.round(b.quantifiedBullets * 0.6 + b.actionVerbs * 0.4),
  };
}

export function weightedScore(b: DeterministicAtsBreakdown) {
  const values = ruleValues(b);
  return Math.round(
    checks.reduce((sum, [key, , weight]) => sum + values[key] * weight, 0) / 100
  );
}

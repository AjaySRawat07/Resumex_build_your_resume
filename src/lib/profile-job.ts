import { z } from "zod";
import type { ResumeData } from "@/types/resume";
import type { ProfileReviewDraft } from "./profile-review";
import {
  containsWholeTerm,
  flattenResumeEvidence,
  getSkillAliases,
  normalizeSkillKey,
  PROFILE_SKILL_ALIASES,
} from "./profile-score";

export type JobRequirementPriority = "required" | "preferred" | "context";

export const jobRequirementSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  label: z.string().trim().min(2).max(100),
  priority: z.enum(["required", "preferred", "context"]),
  quote: z.string().trim().min(2).max(240),
  alternatives: z.array(z.string().trim().min(1).max(80)).min(1).max(8),
});

export const jobRequirementsResponseSchema = z.object({
  requirements: z.array(jobRequirementSchema).max(12),
});

export interface ConfirmedJobRequirement {
  id: string;
  label: string;
  priority: JobRequirementPriority;
  quote: string;
  alternatives: string[];
  confirmed: boolean;
  /** Optional user-confirmed supporting phrase for responsibility criteria. */
  userSupportPhrase?: string;
}

export interface JobRequirementMatch {
  requirement: ConfirmedJobRequirement;
  status: "supported" | "resume_only" | "unmatched";
  supportingPhrase?: string;
  matchedAlternative?: string;
  resumeSupportPhrase?: string;
}

export interface JobCoverageSummary {
  /** Definitive fraction shown only when job list is confirmed, profile is complete, and >=1 required group exists. */
  showDefinitiveRatio: boolean;
  supportedRequiredCount: number;
  confirmedRequiredCount: number;
  provisionalSupportedCount: number;
  requiredMatches: JobRequirementMatch[];
  preferredMatches: JobRequirementMatch[];
  contextMatches: JobRequirementMatch[];
  reasonWithheld?: string;
}

const NON_EXPERIENCE_PREFIX_RE =
  /\b(?:no experience(?: with| in)?|without(?: experience in)?|never used|haven't used|not experienced(?: in| with)?|lacks?|learning|currently learning|studying|interested in|looking to learn|want to learn|exploring|familiarizing(?: myself)? with)\b[^.!?\n]{0,40}/i;

/**
 * Checks whether a term appears as actual demonstrated experience rather than
 * inside a negation or "learning / interested in" disclaimer.
 */
export function findSupportingPhrase(
  text: string,
  term: string
): string | null {
  if (!text.trim() || !term.trim()) return null;
  const aliases = getSkillAliases(term);
  const segments = text
    .split(/(?<=[.!?\n])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const segment of segments) {
    const matchedAlias = aliases.find((alias) =>
      containsWholeTerm(segment, alias)
    );
    if (!matchedAlias) continue;

    // Reject negations, "learning X", or "interested in X" right before the term
    const negMatch = segment.match(NON_EXPERIENCE_PREFIX_RE);
    if (negMatch && containsWholeTerm(negMatch[0], matchedAlias)) {
      continue;
    }
    // Also check if the full short clause is "learning X" / "no X experience"
    if (
      new RegExp(
        `\\b(?:no|without|learning|interested in|want to learn|studying|exploring)\\b[^,.;\\n]{0,35}\\b${matchedAlias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
        "i"
      ).test(segment)
    ) {
      continue;
    }

    return segment.slice(0, 140);
  }
  return null;
}

function normalizeForQuoteSearch(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Verifies Task B outputs against the actual job description:
 * - Rejects quotes absent from the posting
 * - Deduplicates alternatives and requirement groups after alias normalization
 * - Keeps C, C++, C#, and .NET distinct
 */
export function verifyJobRequirements(params: {
  jobDescription: string;
  rawRequirements: Array<z.infer<typeof jobRequirementSchema>>;
}): {
  requirements: ConfirmedJobRequirement[];
  rejectedCount: number;
  flaggedTooMany: boolean;
} {
  const normJd = normalizeForQuoteSearch(params.jobDescription);
  if (!normJd) {
    return { requirements: [], rejectedCount: 0, flaggedTooMany: false };
  }

  const seenGroupKeys = new Set<string>();
  const verified: ConfirmedJobRequirement[] = [];
  let rejectedCount = 0;

  for (const item of params.rawRequirements) {
    if (verified.length >= 12) break;
    const normQuote = normalizeForQuoteSearch(item.quote);
    if (!normQuote || !normJd.includes(normQuote)) {
      rejectedCount++;
      continue;
    }

    // Deduplicate alternatives after alias normalization while preserving punctuation
    const uniqueAlts: string[] = [];
    const altKeys: string[] = [];
    const seenAlts = new Set<string>();
    for (const alt of item.alternatives) {
      const key = normalizeSkillKey(alt);
      if (!key || seenAlts.has(key)) continue;
      seenAlts.add(key);
      uniqueAlts.push(alt.trim());
      altKeys.push(key);
    }
    if (uniqueAlts.length === 0) {
      rejectedCount++;
      continue;
    }

    const groupKey = [...altKeys].sort().join("|");
    if (seenGroupKeys.has(groupKey)) {
      rejectedCount++;
      continue;
    }
    seenGroupKeys.add(groupKey);

    verified.push({
      id: `req-${verified.length + 1}-${groupKey.replace(/[^a-z0-9+.#-]/g, "").slice(0, 24)}`,
      label: item.label.trim(),
      priority: item.priority,
      quote: item.quote.trim(),
      alternatives: uniqueAlts,
      confirmed: false,
    });
  }

  return {
    requirements: verified,
    rejectedCount,
    flaggedTooMany: params.rawRequirements.length >= 12,
  };
}

/**
 * Deterministic fallback requirement extractor used when AI Task B is unavailable
 * or skipped. Finds explicit "X or Y" alternatives and canonical skills quoted
 * directly from the posting.
 */
export function extractDeterministicJobRequirements(
  jobDescription: string
): ConfirmedJobRequirement[] {
  const text = jobDescription.trim();
  if (text.length < 20) return [];

  const found: Array<z.infer<typeof jobRequirementSchema>> = [];
  const sentences = text
    .split(/(?<=[.!?\n])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const sentence of sentences) {
    const isPreferred = /\b(?:plus|bonus|nice to have|preferred|desirable|optional)\b/i.test(
      sentence
    );
    const isRequired =
      !isPreferred &&
      /\b(?:required|must have|essential|strong fundamentals|proficient in|experience with|hands-on)\b/i.test(
        sentence
      );
    const priority: JobRequirementPriority = isPreferred
      ? "preferred"
      : isRequired
        ? "required"
        : "context";

    // Detect "X or Y" skill alternatives first (e.g. "React or Vue")
    const orMatch = sentence.match(
      /\b([A-Za-z0-9+#.]{2,20})\s+or\s+([A-Za-z0-9+#.]{2,20})\b/
    );
    if (orMatch) {
      const a = orMatch[1]!;
      const b = orMatch[2]!;
      const knownA = PROFILE_SKILL_ALIASES.find((g) =>
        g.aliases.includes(a.toLowerCase()) || g.canonical.toLowerCase() === a.toLowerCase()
      );
      const knownB = PROFILE_SKILL_ALIASES.find((g) =>
        g.aliases.includes(b.toLowerCase()) || g.canonical.toLowerCase() === b.toLowerCase()
      );
      if (knownA && knownB && knownA.canonical !== knownB.canonical) {
        found.push({
          label: `${knownA.canonical} or ${knownB.canonical}`,
          priority,
          quote: orMatch[0],
          alternatives: [knownA.canonical, knownB.canonical],
        });
      }
    }

    for (const group of PROFILE_SKILL_ALIASES) {
      const matchedAlias = group.aliases.find((alias) =>
        containsWholeTerm(sentence, alias)
      );
      if (!matchedAlias) continue;
      // Avoid duplicating a skill already grouped in an "X or Y" alternative above
      if (
        found.some((existing) =>
          existing.alternatives.some(
            (alt) => normalizeSkillKey(alt) === group.canonical.toLowerCase()
          )
        )
      ) {
        continue;
      }
      const exactMatch = sentence.match(
        new RegExp(matchedAlias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
      );
      found.push({
        label: group.canonical,
        priority,
        quote: exactMatch ? exactMatch[0] : group.canonical,
        alternatives: [group.canonical],
      });
    }
  }

  return verifyJobRequirements({
    jobDescription: text,
    rawRequirements: found.slice(0, 12),
  }).requirements;
}

/**
 * Evaluates confirmed job criteria against visible confirmed profile text.
 * Resume-only evidence is surfaced separately and NEVER counted as visible
 * profile coverage. Unseen sections withhold a definitive ratio.
 */
export function evaluateJobCoverage(params: {
  draft: ProfileReviewDraft;
  isProfilePartial: boolean;
  requirements: ConfirmedJobRequirement[];
  requirementsListConfirmed: boolean;
  confirmedResume?: ResumeData | null;
}): JobCoverageSummary {
  const visibleProfileText = [
    params.draft.sectionStatus.headline === "supplied" ? params.draft.headline : "",
    params.draft.sectionStatus.about === "supplied" ? params.draft.about : "",
    params.draft.sectionStatus.skills === "supplied" ? params.draft.skills : "",
    params.draft.sectionStatus.experience === "supplied" ? params.draft.experience : "",
    params.draft.platform === "naukri" &&
    params.draft.sectionStatus.preferences === "supplied"
      ? `${params.draft.desiredRole} ${params.draft.locationPreference}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const resumeEvidence = flattenResumeEvidence(params.confirmedResume);

  const evaluateItem = (req: ConfirmedJobRequirement): JobRequirementMatch => {
    // Allow explicit user-confirmed supporting phrase for responsibility criteria
    if (
      req.userSupportPhrase?.trim() &&
      visibleProfileText
        .toLowerCase()
        .includes(req.userSupportPhrase.trim().toLowerCase())
    ) {
      return {
        requirement: req,
        status: "supported",
        supportingPhrase: req.userSupportPhrase.trim(),
        matchedAlternative: req.label,
      };
    }

    for (const alt of req.alternatives) {
      const phrase = findSupportingPhrase(visibleProfileText, alt);
      if (phrase) {
        return {
          requirement: req,
          status: "supported",
          supportingPhrase: phrase,
          matchedAlternative: alt,
        };
      }
    }

    // Check optional saved resume separately — never counts as visible profile match
    if (resumeEvidence.fullText) {
      for (const alt of req.alternatives) {
        const resumePhrase = findSupportingPhrase(resumeEvidence.fullText, alt);
        if (resumePhrase) {
          return {
            requirement: req,
            status: "resume_only",
            matchedAlternative: alt,
            resumeSupportPhrase: resumePhrase,
          };
        }
      }
    }

    return {
      requirement: req,
      status: "unmatched",
    };
  };

  const requiredMatches = params.requirements
    .filter((r) => r.priority === "required")
    .map(evaluateItem);
  const preferredMatches = params.requirements
    .filter((r) => r.priority === "preferred")
    .map(evaluateItem);
  const contextMatches = params.requirements
    .filter((r) => r.priority === "context")
    .map(evaluateItem);

  const supportedRequiredCount = requiredMatches.filter(
    (m) => m.status === "supported"
  ).length;
  const confirmedRequiredCount = requiredMatches.length;

  let reasonWithheld: string | undefined;
  if (!params.requirementsListConfirmed) {
    reasonWithheld = "Confirm the extracted job criteria list before freezing a coverage ratio.";
  } else if (params.isProfilePartial) {
    reasonWithheld = "Some profile sections are skipped or unseen, so full coverage is provisional.";
  } else if (confirmedRequiredCount === 0) {
    reasonWithheld = "No required criteria were confirmed from this posting.";
  }

  return {
    showDefinitiveRatio: !reasonWithheld,
    supportedRequiredCount,
    confirmedRequiredCount,
    provisionalSupportedCount: supportedRequiredCount,
    requiredMatches,
    preferredMatches,
    contextMatches,
    reasonWithheld,
  };
}

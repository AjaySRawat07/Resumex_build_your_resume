import type {
  ProfilePlatform,
  ProfileReviewDraft,
  ProfileSectionKey,
  SectionStatus,
} from "./profile-review";

export type ProfileSourceStatus =
  | "unchecked"
  | "format_checked"
  | "account_matched"
  | "unavailable"
  | "mismatch"
  | "user_confirmed";

export type ExcerptQuality = "clear" | "partial" | "unclear";

export type SnapshotImageKind =
  | "profile"
  | "wrong_platform"
  | "multiple_profiles"
  | "unreadable"
  | "unrelated";

export type ExtractedSectionName =
  | "headline"
  | "about"
  | "experience"
  | "skills"
  | "desiredRole"
  | "locationPreference";

export interface ProfileExcerpt {
  id: string;
  sourceId: string;
  sourceLabel: string;
  section: ExtractedSectionName;
  text: string;
  quality: ExcerptQuality;
}

export interface SnapshotUploadItem {
  id: string;
  label: string;
  previewUrl: string;
  file: File;
  status: "pending" | "reading" | "done" | "error";
  imageKind?: SnapshotImageKind;
  visibleHandle?: string | null;
  excerpts: ProfileExcerpt[];
  error?: string;
}

export interface SectionProvenance {
  section: ProfileSectionKey;
  sourceIds: string[];
  sourceLabels: string[];
  originalExcerpts: ProfileExcerpt[];
  hasConflict: boolean;
  hasUncertainQuality: boolean;
  confirmed: boolean;
  revision: number;
}

export interface ParsedProfileLink {
  ok: true;
  platform: ProfilePlatform;
  canonicalUrl: string;
  handle: string | null;
  referenceOnly: boolean;
  note: string;
}

export interface InvalidProfileLink {
  ok: false;
  error: string;
  suggestScreenshots: boolean;
}

export type ProfileLinkValidation = ParsedProfileLink | InvalidProfileLink;

const LINKEDIN_HOST_RE = /^(?:(?:www|[a-z]{2})\.)?linkedin\.com$/i;
const NAUKRI_HOST_RE = /^(?:www\.)?naukri\.com$/i;
const LINKEDIN_HANDLE_RE = /^[a-z0-9][a-z0-9._%-]{1,98}[a-z0-9]$/i;

const LINKEDIN_NON_MEMBER_PREFIXES = new Set([
  "company",
  "jobs",
  "feed",
  "school",
  "posts",
  "messaging",
  "mynetwork",
  "notifications",
  "search",
  "learning",
  "events",
  "groups",
  "pulse",
  "sales",
  "talent",
  "redir",
  "safety",
]);

const NAUKRI_GENERIC_PATHS = [
  /^\/?$/i,
  /^\/mnjuser\/(?:homepage|profile|inbox|recommendedjobs)\b/i,
  /^\/nlogin\b/i,
  /^\/jobs\b/i,
];

/**
 * Strictly validates a pasted profile URL locally without network calls or AI.
 * Rejects non-HTTPS, credentials, custom ports, lookalike hosts, redirect links,
 * and non-member LinkedIn paths. Strips tracking query params and fragments.
 */
export function validateProfileUrl(
  platform: ProfilePlatform,
  rawInput: string
): ProfileLinkValidation {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: `Paste your ${platform === "linkedin" ? "LinkedIn" : "Naukri"} profile link, or use screenshots instead.`,
      suggestScreenshots: true,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: "Enter a full HTTPS profile link (for example https://www.linkedin.com/in/your-handle).",
      suggestScreenshots: true,
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      ok: false,
      error: "Only standard HTTPS profile links are accepted.",
      suggestScreenshots: true,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: "Remove credentials from the URL.",
      suggestScreenshots: false,
    };
  }

  if (parsed.port) {
    return {
      ok: false,
      error: "Profile links with custom ports are not supported.",
      suggestScreenshots: true,
    };
  }

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);

  if (platform === "linkedin") {
    if (!LINKEDIN_HOST_RE.test(host)) {
      return {
        ok: false,
        error:
          "Use an exact linkedin.com member link (such as https://www.linkedin.com/in/your-handle), or upload screenshots instead.",
        suggestScreenshots: true,
      };
    }

    const first = segments[0]?.toLowerCase() ?? "";
    if (first !== "in" || segments.length < 2) {
      const hint = LINKEDIN_NON_MEMBER_PREFIXES.has(first)
        ? "Company, job, feed, and redirect links cannot be reviewed as a member profile."
        : "Use your personal LinkedIn member URL starting with /in/.";
      return {
        ok: false,
        error: hint,
        suggestScreenshots: true,
      };
    }

    let handle = segments[1] ?? "";
    try {
      handle = decodeURIComponent(handle);
    } catch {
      return {
        ok: false,
        error: "That LinkedIn handle contains invalid encoding. Check the link or upload screenshots.",
        suggestScreenshots: true,
      };
    }

    if (!LINKEDIN_HANDLE_RE.test(handle) || segments.length > 3) {
      return {
        ok: false,
        error: "Enter a clean LinkedIn member profile URL like https://www.linkedin.com/in/your-handle.",
        suggestScreenshots: true,
      };
    }

    const canonicalHandle = handle.toLowerCase();
    return {
      ok: true,
      platform: "linkedin",
      canonicalUrl: `https://www.linkedin.com/in/${encodeURIComponent(canonicalHandle)}`,
      handle: canonicalHandle,
      referenceOnly: false,
      note: "Link format checked locally. Add screenshots or paste sections to review your full profile.",
    };
  }

  // Naukri validation (reference-only; no external candidate connector established)
  if (!NAUKRI_HOST_RE.test(host)) {
    return {
      ok: false,
      error:
        "Use a naukri.com link for reference, or continue directly with screenshots or manual text.",
      suggestScreenshots: true,
    };
  }

  const cleanPath = `/${segments.join("/")}`;
  const isGenericDashboard = NAUKRI_GENERIC_PATHS.some((re) => re.test(cleanPath));
  if (isGenericDashboard) {
    return {
      ok: true,
      platform: "naukri",
      canonicalUrl: `https://www.naukri.com${cleanPath === "/" ? "" : cleanPath}`,
      handle: null,
      referenceOnly: true,
      note: "A signed-in Naukri dashboard link cannot identify an individual profile. Continue with screenshots or pasted sections.",
    };
  }

  return {
    ok: true,
    platform: "naukri",
    canonicalUrl: `https://www.naukri.com${cleanPath}`,
    handle: null,
    referenceOnly: true,
    note: "Saved as a local reference only. Upload screenshots or paste your Naukri sections to run the review.",
  };
}

export function normalizeHandleSegment(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw
    .trim()
    .replace(/^https?:\/\/(?:www\.)?linkedin\.com\/in\//i, "")
    .replace(/^\/+/, "")
    .replace(/\/.*$/, "")
    .replace(/[?#].*$/, "")
    .trim()
    .toLowerCase();
  if (!trimmed || trimmed.includes("@") || /\s/.test(trimmed)) return null;
  if (!LINKEDIN_HANDLE_RE.test(trimmed)) return null;
  return trimmed;
}

export type HandleComparisonResult = "unconfirmed" | "matches" | "mismatch";

export function compareProfileHandles(
  enteredHandle: string | null | undefined,
  visibleHandle: string | null | undefined
): HandleComparisonResult {
  const a = normalizeHandleSegment(enteredHandle);
  const b = normalizeHandleSegment(visibleHandle);
  if (!a || !b) return "unconfirmed";
  return a === b ? "matches" : "mismatch";
}

function normalizeForOverlap(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Deduplicates overlapping text captured across multiple screenshots of the
 * same section while retaining conflicting passages for user review.
 */
export function mergeSectionExcerpts(excerpts: ProfileExcerpt[]): {
  mergedText: string;
  uniqueExcerpts: ProfileExcerpt[];
  hasConflict: boolean;
  hasUncertainQuality: boolean;
} {
  if (excerpts.length === 0) {
    return {
      mergedText: "",
      uniqueExcerpts: [],
      hasConflict: false,
      hasUncertainQuality: false,
    };
  }

  const deduped: ProfileExcerpt[] = [];
  for (const item of excerpts) {
    const norm = normalizeForOverlap(item.text);
    if (!norm) continue;
    const existingIdx = deduped.findIndex((prev) => {
      const prevNorm = normalizeForOverlap(prev.text);
      return prevNorm === norm || prevNorm.includes(norm) || norm.includes(prevNorm);
    });
    if (existingIdx === -1) {
      deduped.push(item);
    } else {
      // Keep the longer / clearer excerpt when one overlaps another
      const prev = deduped[existingIdx]!;
      const prevScore =
        (prev.quality === "clear" ? 2 : prev.quality === "partial" ? 1 : 0) * 10000 +
        prev.text.length;
      const nextScore =
        (item.quality === "clear" ? 2 : item.quality === "partial" ? 1 : 0) * 10000 +
        item.text.length;
      if (nextScore > prevScore) {
        deduped[existingIdx] = item;
      }
    }
  }

  // Detect conflicting captures for single-value sections (like headline or desiredRole)
  const hasConflict =
    deduped.length > 1 &&
    deduped.some(
      (item) =>
        item.section === "headline" ||
        item.section === "desiredRole" ||
        item.section === "locationPreference"
    );

  const hasUncertainQuality = deduped.some((item) => item.quality !== "clear");

  // Join multi-part excerpts cleanly (e.g. Experience spanning 2 screenshots)
  const mergedText =
    deduped[0]?.section === "skills"
      ? [
          ...new Set(
            deduped
              .flatMap((d) => d.text.split(/[,;|\n•·]+/))
              .map((s) => s.trim())
              .filter(Boolean)
          ),
        ].join(", ")
      : deduped.map((d) => d.text.trim()).join("\n");

  return {
    mergedText,
    uniqueExcerpts: deduped,
    hasConflict,
    hasUncertainQuality,
  };
}

export function mapExtractedToSectionKey(
  section: ExtractedSectionName
): ProfileSectionKey {
  if (section === "desiredRole" || section === "locationPreference") {
    return "preferences";
  }
  return section;
}

/**
 * Builds an unconfirmed draft from extracted snapshot excerpts.
 * Unseen, cropped, unclear, or conflicting sections stay `skipped` until
 * explicitly confirmed by the user (never silently treated as confirmed or empty).
 */
export function buildDraftFromSnapshots(params: {
  platform: ProfilePlatform;
  targetRole: string;
  jobDescription: string;
  selectedResumeId: string | null;
  snapshots: SnapshotUploadItem[];
  existingDraft?: ProfileReviewDraft;
}): {
  draft: ProfileReviewDraft;
  provenance: Record<ProfileSectionKey, SectionProvenance>;
  visibleHandles: Array<{ sourceId: string; sourceLabel: string; handle: string }>;
} {
  const allExcerpts = params.snapshots.flatMap((snap) =>
    snap.status === "done" && snap.imageKind === "profile" ? snap.excerpts : []
  );

  const visibleHandles = params.snapshots
    .filter(
      (snap) =>
        snap.status === "done" &&
        snap.imageKind === "profile" &&
        Boolean(normalizeHandleSegment(snap.visibleHandle))
    )
    .map((snap) => ({
      sourceId: snap.id,
      sourceLabel: snap.label,
      handle: normalizeHandleSegment(snap.visibleHandle)!,
    }));

  const bySection = (name: ExtractedSectionName) =>
    allExcerpts.filter((ex) => ex.section === name);

  const headlineMerged = mergeSectionExcerpts(bySection("headline"));
  const aboutMerged = mergeSectionExcerpts(bySection("about"));
  const skillsMerged = mergeSectionExcerpts(bySection("skills"));
  const expMerged = mergeSectionExcerpts(bySection("experience"));
  const desiredMerged = mergeSectionExcerpts(bySection("desiredRole"));
  const locationMerged = mergeSectionExcerpts(bySection("locationPreference"));

  const statusFor = (
    merged: ReturnType<typeof mergeSectionExcerpts>,
    existingText: string,
    existingStatus: SectionStatus
  ): SectionStatus => {
    if (merged.uniqueExcerpts.length > 0) {
      return merged.hasConflict || merged.hasUncertainQuality
        ? "skipped"
        : "supplied";
    }
    if (existingText.trim()) return existingStatus;
    return "skipped";
  };

  const base = params.existingDraft;
  const headline = headlineMerged.mergedText || base?.headline || "";
  const about = aboutMerged.mergedText || base?.about || "";
  const skills = skillsMerged.mergedText || base?.skills || "";
  const experience = expMerged.mergedText || base?.experience || "";
  const desiredRole = desiredMerged.mergedText || base?.desiredRole || "";
  const locationPreference =
    locationMerged.mergedText || base?.locationPreference || "";

  const prefExcerpts = [
    ...desiredMerged.uniqueExcerpts,
    ...locationMerged.uniqueExcerpts,
  ];
  const prefHasConflict =
    desiredMerged.hasConflict || locationMerged.hasConflict;
  const prefUncertain =
    desiredMerged.hasUncertainQuality || locationMerged.hasUncertainQuality;

  const sectionStatus: ProfileReviewDraft["sectionStatus"] = {
    headline: statusFor(
      headlineMerged,
      base?.headline ?? "",
      base?.sectionStatus.headline ?? "skipped"
    ),
    about: statusFor(
      aboutMerged,
      base?.about ?? "",
      base?.sectionStatus.about ?? "skipped"
    ),
    skills: statusFor(
      skillsMerged,
      base?.skills ?? "",
      base?.sectionStatus.skills ?? "skipped"
    ),
    experience: statusFor(
      expMerged,
      base?.experience ?? "",
      base?.sectionStatus.experience ?? "skipped"
    ),
    preferences:
      params.platform === "naukri"
        ? prefExcerpts.length > 0
          ? prefHasConflict || prefUncertain
            ? "skipped"
            : "supplied"
          : (base?.desiredRole || base?.locationPreference)
            ? base?.sectionStatus.preferences ?? "supplied"
            : "skipped"
        : "supplied",
  };

  const draft: ProfileReviewDraft = {
    platform: params.platform,
    targetRole: params.targetRole,
    headline,
    about,
    skills,
    experience,
    useProjects: base?.useProjects ?? false,
    desiredRole: params.platform === "naukri" ? desiredRole : "",
    locationPreference: params.platform === "naukri" ? locationPreference : "",
    jobDescription: params.jobDescription,
    selectedResumeId: params.selectedResumeId,
    sectionStatus,
  };

  const makeProv = (
    section: ProfileSectionKey,
    excerpts: ProfileExcerpt[],
    hasConflict: boolean,
    hasUncertainQuality: boolean
  ): SectionProvenance => ({
    section,
    sourceIds: [...new Set(excerpts.map((e) => e.sourceId))],
    sourceLabels: [...new Set(excerpts.map((e) => e.sourceLabel))],
    originalExcerpts: excerpts,
    hasConflict,
    hasUncertainQuality,
    confirmed: excerpts.length > 0 && !hasConflict && !hasUncertainQuality,
    revision: 1,
  });

  const provenance: Record<ProfileSectionKey, SectionProvenance> = {
    headline: makeProv(
      "headline",
      headlineMerged.uniqueExcerpts,
      headlineMerged.hasConflict,
      headlineMerged.hasUncertainQuality
    ),
    about: makeProv(
      "about",
      aboutMerged.uniqueExcerpts,
      aboutMerged.hasConflict,
      aboutMerged.hasUncertainQuality
    ),
    skills: makeProv(
      "skills",
      skillsMerged.uniqueExcerpts,
      skillsMerged.hasConflict,
      skillsMerged.hasUncertainQuality
    ),
    experience: makeProv(
      "experience",
      expMerged.uniqueExcerpts,
      expMerged.hasConflict,
      expMerged.hasUncertainQuality
    ),
    preferences: makeProv(
      "preferences",
      prefExcerpts,
      prefHasConflict,
      prefUncertain
    ),
  };

  return { draft, provenance, visibleHandles };
}

export function getSourceStatusCopy(status: ProfileSourceStatus): {
  badge: string;
  detail: string;
} {
  switch (status) {
    case "format_checked":
      return {
        badge: "Link format checked",
        detail: "The profile URL format is valid. Add screenshots or paste sections to review.",
      };
    case "account_matched":
      return {
        badge: "LinkedIn account matched",
        detail: "Verified server-side against an authorised LinkedIn session.",
      };
    case "unavailable":
      return {
        badge: "Screenshots needed",
        detail: "No live profile connector is enabled. Upload screenshots or enter sections manually.",
      };
    case "mismatch":
      return {
        badge: "Check which profile to review",
        detail: "A screenshot handle conflicts with the link you entered. Correct the link or remove the conflicting screenshot before merging.",
      };
    case "user_confirmed":
      return {
        badge: "Ready to review",
        detail: "Your confirmed sections are ready. Confirming text does not prove external account ownership.",
      };
    default:
      return {
        badge: "Not checked yet",
        detail: "Start with a profile link, screenshots, or manual sections.",
      };
  }
}

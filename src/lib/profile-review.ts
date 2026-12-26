import { z } from "zod";
import type { ResumeData } from "@/types/resume";

export type ProfilePlatform = "linkedin" | "naukri";

export type SectionStatus = "supplied" | "skipped" | "empty";

export type ProfileSectionKey =
  | "headline"
  | "about"
  | "skills"
  | "experience"
  | "preferences";

export const PROFILE_FIELD_LIMITS = {
  targetRole: 120,
  headline: 300,
  about: 3_000,
  skills: 1_500,
  experience: 6_000,
  desiredRole: 120,
  locationPreference: 120,
  jobDescription: 10_000,
  totalRequestChars: 24_000,
} as const;

const URL_ONLY_RE =
  /^(?:https?:\/\/|www\.)\S+$|^(?:[a-z0-9-]+\.)?(?:linkedin\.com|naukri\.com)\/\S+$/i;

export function isUrlOnlyText(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return URL_ONLY_RE.test(trimmed);
}

const sectionStatusSchema = z.enum(["supplied", "skipped", "empty"]);

function cleanTextField(max: number, label: string) {
  return z
    .string()
    .transform((v) => v.replace(/\r\n?/g, "\n").trim())
    .refine((v) => v.length <= max, {
      message: `${label} must be ${max.toLocaleString("en-US")} characters or fewer.`,
    })
    .refine((v) => !isUrlOnlyText(v), {
      message: `Paste your ${label.toLowerCase()} text instead of a profile URL.`,
    });
}

const baseProfileSchema = z.object({
  targetRole: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .refine((v) => v.length >= 2, {
      message: "Enter a target role (at least 2 characters).",
    })
    .refine((v) => v.length <= PROFILE_FIELD_LIMITS.targetRole, {
      message: `Target role must be ${PROFILE_FIELD_LIMITS.targetRole} characters or fewer.`,
    })
    .refine((v) => !isUrlOnlyText(v), {
      message: "Enter a role title, not a URL.",
    }),
  headline: cleanTextField(PROFILE_FIELD_LIMITS.headline, "Headline"),
  about: cleanTextField(PROFILE_FIELD_LIMITS.about, "About or summary"),
  skills: cleanTextField(PROFILE_FIELD_LIMITS.skills, "Skills"),
  experience: cleanTextField(
    PROFILE_FIELD_LIMITS.experience,
    "Experience or projects"
  ),
  useProjects: z.boolean().default(false),
  jobDescription: cleanTextField(
    PROFILE_FIELD_LIMITS.jobDescription,
    "Job description"
  ).default(""),
  selectedResumeId: z.string().trim().max(80).nullable().optional().default(null),
  sectionStatus: z.object({
    headline: sectionStatusSchema.default("supplied"),
    about: sectionStatusSchema.default("supplied"),
    skills: sectionStatusSchema.default("supplied"),
    experience: sectionStatusSchema.default("supplied"),
    preferences: sectionStatusSchema.default("supplied"),
  }),
});

export const linkedinProfileSchema = baseProfileSchema.extend({
  platform: z.literal("linkedin"),
  desiredRole: z.string().optional().default(""),
  locationPreference: z.string().optional().default(""),
});

export const naukriProfileSchema = baseProfileSchema.extend({
  platform: z.literal("naukri"),
  desiredRole: cleanTextField(
    PROFILE_FIELD_LIMITS.desiredRole,
    "Desired role"
  ).default(""),
  locationPreference: cleanTextField(
    PROFILE_FIELD_LIMITS.locationPreference,
    "Location or remote preference"
  ).default(""),
});

function hasAtLeastOneReviewedSection(
  data: z.infer<typeof linkedinProfileSchema> | z.infer<typeof naukriProfileSchema>
): boolean {
  const coreKeys: Array<"headline" | "about" | "skills" | "experience"> = [
    "headline",
    "about",
    "skills",
    "experience",
  ];
  for (const key of coreKeys) {
    const status = data.sectionStatus[key];
    if (status === "empty") return true;
    if (status === "supplied" && data[key].trim().length > 0) return true;
  }
  if (data.platform === "naukri") {
    const prefStatus = data.sectionStatus.preferences;
    if (prefStatus === "empty") return true;
    if (
      prefStatus === "supplied" &&
      (data.desiredRole.trim().length > 0 ||
        data.locationPreference.trim().length > 0)
    ) {
      return true;
    }
  }
  return false;
}

function totalInputChars(
  data: z.infer<typeof linkedinProfileSchema> | z.infer<typeof naukriProfileSchema>
): number {
  return (
    data.targetRole.length +
    data.headline.length +
    data.about.length +
    data.skills.length +
    data.experience.length +
    data.desiredRole.length +
    data.locationPreference.length +
    data.jobDescription.length
  );
}

export const profileReviewInputSchema = z
  .discriminatedUnion("platform", [linkedinProfileSchema, naukriProfileSchema])
  .superRefine((data, ctx) => {
    if (!hasAtLeastOneReviewedSection(data)) {
      ctx.addIssue({
        code: "custom",
        path: ["headline"],
        message:
          "Paste at least one profile section or mark a section as missing on your profile.",
      });
    }
    if (totalInputChars(data) > PROFILE_FIELD_LIMITS.totalRequestChars) {
      ctx.addIssue({
        code: "custom",
        path: ["experience"],
        message: `Keep total pasted text under ${PROFILE_FIELD_LIMITS.totalRequestChars.toLocaleString("en-US")} characters.`,
      });
    }
  });

export type ProfileReviewDraft = z.infer<typeof profileReviewInputSchema>;

export const selectableAiSections = [
  "headline",
  "about",
  "skills",
  "experience",
  "preferences",
] as const;

export const approvedEvidenceItemSchema = z.object({
  sourceId: z.string().trim().min(1).max(64),
  sourceLabel: z.string().trim().min(1).max(80),
  section: z.enum([
    "headline",
    "about",
    "skills",
    "experience",
    "preferences",
    "resume",
  ]),
  text: z.string().trim().min(1).max(6_000),
});

export type ApprovedEvidenceItem = z.infer<typeof approvedEvidenceItemSchema>;

export const profileReviewAiRequestSchema = z.object({
  draft: profileReviewInputSchema,
  selectedSections: z
    .array(z.enum(selectableAiSections))
    .min(1, "Select at least one section for edit suggestions.")
    .max(5),
  draftFingerprint: z.string().trim().min(4).max(120).optional(),
  /** Strict allowlist of supporting excerpts the user explicitly permitted. */
  approvedEvidence: z.array(approvedEvidenceItemSchema).max(12).optional(),
  /** Whether the user explicitly permitted sharing their selected saved resume for this request. */
  includeResumeEvidence: z.boolean().optional().default(true),
  /** Confirmed job criteria from Task B (optional). */
  confirmedRequirements: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(100),
        priority: z.enum(["required", "preferred", "context"]),
        quote: z.string().trim().min(1).max(240),
        alternatives: z.array(z.string().trim().min(1).max(80)).min(1).max(8),
      })
    )
    .max(12)
    .optional(),
  /** Concise labels of failed rule checks (no numeric scores). */
  failedChecks: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
});

export type ProfileReviewAiRequest = z.infer<typeof profileReviewAiRequestSchema>;

export interface ProfileEditSuggestion {
  id: string;
  section: ProfileSectionKey;
  title: string;
  before: string;
  after: string;
  reason: string;
  evidence: string;
  resolvedSourceId?: string;
  resolvedSourceLabel?: string;
  missingFactPrompt?: string;
  source: "rule" | "ai";
  fingerprint: string;
}

export interface ProfileReviewAiResponse {
  suggestions: ProfileEditSuggestion[];
  rejectedCount: number;
  requestId: string;
  promptVersion?: string;
  draftFingerprint?: string;
}

export interface SavedResumeSummary {
  id: string;
  title: string;
  targetRole: string;
  isMaster: boolean;
  content: ResumeData;
}

export interface PlatformLabels {
  name: string;
  headline: string;
  headlinePlaceholder: string;
  about: string;
  aboutPlaceholder: string;
  skills: string;
  skillsPlaceholder: string;
  experience: string;
  projectsLabel: string;
  experiencePlaceholder: string;
  projectsPlaceholder: string;
  roleFocusArea: string;
  feedbackArea: "LinkedIn profile review" | "Naukri profile review";
}

export const PLATFORM_LABELS: Record<ProfilePlatform, PlatformLabels> = {
  linkedin: {
    name: "LinkedIn",
    headline: "Headline",
    headlinePlaceholder: "e.g. Frontend Developer | React, TypeScript",
    about: "About",
    aboutPlaceholder:
      "Paste your LinkedIn About summary. Lead with your role and a concrete project or achievement.",
    skills: "Skills",
    skillsPlaceholder: "Comma-separated skills, e.g. React, TypeScript, CSS, Tailwind CSS",
    experience: "Experience",
    projectsLabel: "Projects",
    experiencePlaceholder:
      "Paste 1–2 recent roles or project highlights showing what you built, tools used, and outcomes.",
    projectsPlaceholder:
      "Paste 1–2 academic, personal, or freelance projects showing what you built, tools used, and results.",
    roleFocusArea: "Role focus",
    feedbackArea: "LinkedIn profile review",
  },
  naukri: {
    name: "Naukri",
    headline: "Resume headline",
    headlinePlaceholder:
      "e.g. Full Stack Developer with React, Node.js and PostgreSQL experience",
    about: "Profile summary",
    aboutPlaceholder:
      "Paste your Naukri Profile summary highlighting your target role, skills, and project impact.",
    skills: "Key skills",
    skillsPlaceholder:
      "Comma-separated key skills (put your strongest confirmed target skills first)",
    experience: "Employment",
    projectsLabel: "Projects",
    experiencePlaceholder:
      "Paste recent employment or project entries with your role, tools, and outcome.",
    projectsPlaceholder:
      "Paste internship, capstone, or personal projects with your role, tools, and outcome.",
    roleFocusArea: "Desired role & preferences",
    feedbackArea: "Naukri profile review",
  },
};

/**
 * Sample LinkedIn draft calibrated directly to the Section 9.3 example:
 * - Headline "Software developer": 10/20 (present + concise single line)
 * - About: 10/20 (present + short opening sentence <= 25 words; missing skill + concrete project)
 * - Skills: 20/20 (present, >=3 unique, no duplicates, React backed by experience)
 * - Experience: 20/30 (present, names role/project, describes action, identifies React; missing result & 2nd contribution)
 * - Role focus: 5/10 (role in About = 5, headline skill backed = 0)
 * Total: 65/100. Updating headline to "Frontend Developer | React" lifts Headline (+10) & Role focus (+5) -> 80/100.
 */
export const SAMPLE_LINKEDIN_DRAFT: ProfileReviewDraft = {
  platform: "linkedin",
  targetRole: "Frontend Developer",
  headline: "Software developer",
  about:
    "Frontend Developer focused on building clean user interfaces for web applications. I enjoy collaborating with product designers and writing maintainable code across teams.",
  skills: "React, TypeScript, CSS, Tailwind CSS",
  experience:
    "Frontend Developer — Checkout Web App\nBuilt the responsive multi-step checkout flow using React and TypeScript for the storefront web team.",
  useProjects: false,
  desiredRole: "",
  locationPreference: "",
  jobDescription: "",
  selectedResumeId: null,
  sectionStatus: {
    headline: "supplied",
    about: "supplied",
    skills: "supplied",
    experience: "supplied",
    preferences: "supplied",
  },
};

/**
 * Sample Naukri draft showcasing Naukri-specific checks:
 * - Resume headline: 5/15 (present, missing confirmed role & skill)
 * - Profile summary: 10/15 (present + skill, missing concrete project example)
 * - Key skills: 20/25 (present, >=3 unique, no duplicates, backed by employment; target skill not in top 3)
 * - Employment: 20/25 (present, role named, action, tools; missing stated result)
 * - Desired role & preferences: 15/20 (desired role present, matches target, location supplied; desired role absent from summary)
 * Total: 70/100.
 */
export const SAMPLE_NAUKRI_DRAFT: ProfileReviewDraft = {
  platform: "naukri",
  targetRole: "Full Stack Developer",
  headline: "Software Engineer looking for new opportunities",
  about:
    "Software engineer experienced in Node.js and REST APIs. Passionate about writing reliable code and collaborating in agile product teams.",
  skills: "Git, Jira, Agile, React, Node.js, PostgreSQL",
  experience:
    "Full Stack Developer — Inventory Portal\nBuilt internal order tracking screens and backend endpoints with React, Node.js and PostgreSQL for operations staff.",
  useProjects: false,
  desiredRole: "Full Stack Developer",
  locationPreference: "Bengaluru / Hybrid",
  jobDescription: "",
  selectedResumeId: null,
  sectionStatus: {
    headline: "supplied",
    about: "supplied",
    skills: "supplied",
    experience: "supplied",
    preferences: "supplied",
  },
};

export function createSampleDraft(platform: ProfilePlatform): ProfileReviewDraft {
  const source =
    platform === "linkedin" ? SAMPLE_LINKEDIN_DRAFT : SAMPLE_NAUKRI_DRAFT;
  return {
    ...source,
    sectionStatus: { ...source.sectionStatus },
  };
}

export function createEmptyDraft(platform: ProfilePlatform): ProfileReviewDraft {
  return {
    platform,
    targetRole: "",
    headline: "",
    about: "",
    skills: "",
    experience: "",
    useProjects: false,
    desiredRole: "",
    locationPreference: "",
    jobDescription: "",
    selectedResumeId: null,
    sectionStatus: {
      headline: "supplied",
      about: "supplied",
      skills: "supplied",
      experience: "supplied",
      preferences: "supplied",
    },
  };
}

/**
 * Deterministic lightweight hash used to detect stale AI/rule suggestions
 * when the user switches platforms or edits any field.
 */
export function computeDraftFingerprint(draft: ProfileReviewDraft): string {
  const raw = JSON.stringify({
    p: draft.platform,
    r: draft.targetRole.trim(),
    h: draft.headline.trim(),
    a: draft.about.trim(),
    s: draft.skills.trim(),
    e: draft.experience.trim(),
    u: draft.useProjects,
    dr: draft.desiredRole.trim(),
    lp: draft.locationPreference.trim(),
    jd: draft.jobDescription.trim(),
    rid: draft.selectedResumeId ?? "",
    st: draft.sectionStatus,
  });
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${draft.platform}:${(hash >>> 0).toString(36)}`;
}

export function computeSectionFingerprint(
  draft: ProfileReviewDraft,
  section: ProfileSectionKey
): string {
  const value =
    section === "preferences"
      ? `${draft.desiredRole.trim()}|${draft.locationPreference.trim()}`
      : draft[section].trim();
  const raw = `${draft.platform}:${section}:${draft.sectionStatus[section]}:${value}`;
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${section}:${(hash >>> 0).toString(36)}`;
}

export function validateProfileDraft(draft: ProfileReviewDraft): {
  ok: true;
  data: ProfileReviewDraft;
} | {
  ok: false;
  fieldErrors: Partial<Record<string, string>>;
} {
  const parsed = profileReviewInputSchema.safeParse(draft);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }
  const fieldErrors: Partial<Record<string, string>> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return { ok: false, fieldErrors };
}

import type { ResumeData } from "@/types/resume";
import {
  computeSectionFingerprint,
  PLATFORM_LABELS,
  type ProfileEditSuggestion,
  type ProfilePlatform,
  type ProfileReviewDraft,
  type ProfileSectionKey,
  type SectionStatus,
} from "./profile-review";

export const PROFILE_SCORE_VERSION = "2026-04-v1";
export const CHECK_POINTS = 5;

export interface ProfileCheckResult {
  id: string;
  area: ProfileAreaKey;
  label: string;
  passed: boolean;
  points: number;
  maxPoints: number;
  reason: string;
  subjective?: boolean;
  matchedPhrase?: string;
  evidenceOverride?: boolean;
}

export type ProfileAreaKey =
  | "headline"
  | "about"
  | "skills"
  | "experience"
  | "roleFocus";

export interface ProfileAreaScore {
  key: ProfileAreaKey;
  sectionKey: ProfileSectionKey;
  label: string;
  status: "rated" | "empty" | "skipped";
  earned: number;
  possible: number;
  checks: ProfileCheckResult[];
  writingPrompt?: string;
}

export interface ProfileScoreResult {
  version: string;
  platform: ProfilePlatform;
  /** Shown only when every scored section is supplied or confirmed empty. */
  totalScore: number | null;
  ratedEarned: number;
  ratedPossible: number;
  isPartial: boolean;
  areas: ProfileAreaScore[];
  checks: ProfileCheckResult[];
  /** Optional JD wording suggestions kept strictly separate from the 0–100 rating. */
  jobKeywordSuggestions: string[];
  disclaimer: string;
}

export interface ScoreProfileOptions {
  confirmedResume?: ResumeData | null;
  /** User confirmation overrides for subjective checks (checkId -> true/false). */
  evidenceConfirmations?: Record<string, boolean>;
}

interface SkillAliasGroup {
  canonical: string;
  aliases: readonly string[];
}

export const PROFILE_SKILL_ALIASES: readonly SkillAliasGroup[] = [
  { canonical: "TypeScript", aliases: ["typescript", "ts"] },
  { canonical: "JavaScript", aliases: ["javascript", "js", "es6", "ecmascript"] },
  { canonical: "React", aliases: ["react", "react.js", "reactjs"] },
  { canonical: "Next.js", aliases: ["next.js", "nextjs"] },
  { canonical: "Node.js", aliases: ["node.js", "nodejs"] },
  { canonical: "Python", aliases: ["python"] },
  { canonical: "FastAPI", aliases: ["fastapi", "fast api"] },
  { canonical: "Express", aliases: ["express", "express.js", "expressjs"] },
  { canonical: "PostgreSQL", aliases: ["postgresql", "postgres", "psql"] },
  { canonical: "MongoDB", aliases: ["mongodb", "mongo"] },
  { canonical: "MySQL", aliases: ["mysql"] },
  { canonical: "SQL", aliases: ["sql", "t-sql", "pl/sql"] },
  { canonical: "Redis", aliases: ["redis"] },
  { canonical: "Prisma", aliases: ["prisma", "prisma orm"] },
  { canonical: "Supabase", aliases: ["supabase"] },
  { canonical: "GraphQL", aliases: ["graphql", "gql"] },
  { canonical: "REST APIs", aliases: ["rest", "restful", "rest api", "rest apis"] },
  { canonical: "Tailwind CSS", aliases: ["tailwind", "tailwindcss", "tailwind css"] },
  { canonical: "CSS", aliases: ["css", "css3"] },
  { canonical: "HTML", aliases: ["html", "html5"] },
  { canonical: "Redux", aliases: ["redux", "redux toolkit"] },
  { canonical: "Zustand", aliases: ["zustand"] },
  { canonical: "Playwright", aliases: ["playwright"] },
  { canonical: "Jest", aliases: ["jest", "react testing library"] },
  { canonical: "Cypress", aliases: ["cypress"] },
  { canonical: "CI/CD", aliases: ["ci/cd", "cicd", "github actions", "jenkins"] },
  { canonical: "Docker", aliases: ["docker", "containers", "containerization"] },
  { canonical: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { canonical: "AWS", aliases: ["aws", "amazon web services"] },
  { canonical: "GCP", aliases: ["gcp", "google cloud", "google cloud platform"] },
  { canonical: "Azure", aliases: ["azure", "microsoft azure"] },
  { canonical: "Terraform", aliases: ["terraform"] },
  { canonical: "Linux", aliases: ["linux", "unix", "bash"] },
  { canonical: "Git", aliases: ["git", "github", "gitlab"] },
  { canonical: "Java", aliases: ["java"] },
  { canonical: "Spring Boot", aliases: ["spring boot", "spring"] },
  { canonical: "Go", aliases: ["golang", "go lang"] },
  { canonical: "Angular", aliases: ["angular", "angularjs"] },
  { canonical: "Vue", aliases: ["vue", "vue.js", "vuejs"] },
  { canonical: "C++", aliases: ["c++", "cpp"] },
  { canonical: "C#", aliases: ["c#", "csharp"] },
  { canonical: ".NET", aliases: [".net", "dotnet", "asp.net"] },
  { canonical: "C", aliases: ["c"] },
  { canonical: "Machine Learning", aliases: ["machine learning", "pytorch", "tensorflow", "scikit-learn"] },
  { canonical: "Generative AI", aliases: ["generative ai", "genai", "llm", "llms", "rag"] },
  { canonical: "Accessibility", aliases: ["accessibility", "a11y", "wcag", "aria"] },
  { canonical: "System Design", aliases: ["system design", "microservices", "distributed systems"] },
  { canonical: "Figma", aliases: ["figma"] },
  { canonical: "Jira", aliases: ["jira"] },
  { canonical: "Agile", aliases: ["agile", "scrum"] },
  { canonical: "Power BI", aliases: ["power bi", "powerbi"] },
  { canonical: "Tableau", aliases: ["tableau"] },
  { canonical: "Excel", aliases: ["excel", "microsoft excel"] },
];

const ROLE_ALIAS_GROUPS: readonly (readonly string[])[] = [
  ["frontend developer", "front-end developer", "front end developer", "frontend engineer", "front-end engineer", "front end engineer", "ui developer", "ui engineer"],
  ["backend developer", "back-end developer", "back end developer", "backend engineer", "back-end engineer", "back end engineer"],
  ["full stack developer", "full-stack developer", "fullstack developer", "full stack engineer", "full-stack engineer", "fullstack engineer"],
  ["software engineer", "software developer", "sde", "application developer"],
  ["devops engineer", "site reliability engineer", "sre", "platform engineer", "cloud engineer"],
  ["data analyst", "business analyst", "bi analyst", "analytics engineer"],
  ["data scientist", "machine learning engineer", "ml engineer", "ai engineer"],
  ["qa engineer", "quality assurance engineer", "test engineer", "sdet", "automation engineer"],
  ["product manager", "associate product manager", "technical product manager"],
  ["ui/ux designer", "ux designer", "ui designer", "product designer"],
  ["mobile developer", "android developer", "ios developer", "react native developer", "flutter developer"],
];

const ACTION_VERBS = [
  "architected", "automated", "built", "collaborated", "created", "cut",
  "debugged", "decreased", "delivered", "deployed", "designed", "developed",
  "drove", "engineered", "established", "implemented", "improved", "increased",
  "integrated", "launched", "led", "maintained", "migrated", "modernized",
  "optimized", "orchestrated", "owned", "reduced", "refactored", "redesigned",
  "resolved", "scaled", "shipped", "simplified", "sped", "streamlined", "tested",
  "wrote",
];

const ACTION_VERB_RE = new RegExp(`\\b(?:${ACTION_VERBS.join("|")})\\b`, "i");

const CONCRETE_EXAMPLE_PATTERNS: readonly RegExp[] = [
  /\b(?:built|shipped|launched|developed|designed|created|led|migrated|delivered|automated|architected|implemented|engineered|redesigned)\s+[^.!?\n]{4,90}/i,
  /\b(?:checkout|dashboard|portal|platform|pipeline|marketplace|api|service|app|application|system|tool|extension|cli|storefront|warehouse|tracker)\b[^.!?\n]{0,60}/i,
];

const RESULT_PATTERNS: readonly RegExp[] = [
  // Measurable outcomes (numbers + impact context)
  /\b(?:cut|cutting|reduced|reducing|decreased|decreasing|saved|saving|improved|improving|increased|increasing|boosted|boosting|grew|growing|lifted|accelerated|accelerating|lowered|lowering|achieved|handled|served|supported|reached|passed|maintained)\b[^.!?\n]{0,70}?(?:\d+(?:\.\d+)?\s*(?:%|x|ms|s|sec|seconds|mins|minutes|hours|hrs|days|k|m|\+)|\busers\b|\bcustomers\b|\brequests\b|\buptime\b)/i,
  /\b\d+(?:\.\d+)?\s*(?:%|x)\s+(?:faster|reduction|decrease|increase|improvement|growth|drop|less|more|higher|lower|uptime|coverage|accuracy|conversion)/i,
  /\b(?:from|down from|up from)\s+\d+(?:\.\d+)?\s*(?:ms|s|%|hrs?|hours?|days?)\s+to\s+\d+(?:\.\d+)?\s*(?:ms|s|%|hrs?|hours?|days?)/i,
  // Qualitative outcomes explicitly count per Section 9.3
  /\b(?:cut|cutting|reduced|reducing|eliminated|eliminating|prevented|preventing|improved|improving|increased|increasing|accelerated|accelerating|sped up|speeding up|simplified|simplifying|stabilized|stabilizing|boosted|boosting|raised|raising|lowered|lowering|enabled|enabling|saved|saving)\s+(?:[a-z0-9-]+\s+){0,5}(?:drop-?offs?|errors?|bugs?|latency|load time|build time|deploy(?:ment)? time|manual (?:work|steps|handoffs?|effort)|handoffs?|downtime|tickets?|churn|reliability|stability|accessibility|conversion|throughput|onboarding|checkout speed|page speed|performance|consistency|accuracy|turnaround|review time)\b/i,
  /\b(?:resulting in|leading to|which (?:cut|reduced|improved|increased|saved|enabled|eliminated|helped)|so that|allowing (?:teams?|users?|customers?|staff|engineers?) to)\s+[^.!?\n]{5,90}/i,
  /\b(?:shipped to production|adopted by|used daily by|in production for)\s+[^.!?\n]{3,60}/i,
];

const ROLE_OR_PROJECT_HEADER_RE =
  /(?:^|\n)\s*(?:[-•*]\s*)?(?:[A-Z][A-Za-z0-9/&.+ -]{2,60}\s*(?:—|–|-|\||@|\bat\b|\bin\b)\s*[A-Za-z0-9/&.+ -]{2,60}|(?:Project|Role|Internship|Capstone|App|Platform|Portal|System)\s*[:—–-]\s*[^\n]{3,80})/m;

const ROLE_IN_SENTENCE_RE =
  /\b(?:developer|engineer|intern|analyst|designer|architect|lead|manager|specialist|consultant|scientist|project|capstone|portal|platform|app|application|system|service|dashboard)\b/i;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Case-insensitive whole-term matcher that keeps punctuation meaningful
 * for skills such as C++, C#, .NET, Node.js, and CI/CD.
 */
export function containsWholeTerm(haystack: string, term: string): boolean {
  const clean = term.trim();
  if (!clean || !haystack.trim()) return false;
  const escaped = escapeRegExp(clean);
  const startsWithDot = clean.startsWith(".");
  const left = startsWithDot
    ? "(?:^|[^a-z0-9_+#])"
    : "(?:^|[^a-z0-9_+#.])";
  const right = "(?:$|[^a-z0-9_+#])";
  return new RegExp(`${left}${escaped}${right}`, "i").test(haystack);
}

export function normalizeSkillKey(raw: string): string {
  const trimmed = raw.replace(/\s+/g, " ").trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  for (const group of PROFILE_SKILL_ALIASES) {
    if (group.aliases.includes(lower) || group.canonical.toLowerCase() === lower) {
      return group.canonical.toLowerCase();
    }
  }
  return lower;
}

export function getSkillAliases(raw: string): string[] {
  const trimmed = raw.replace(/\s+/g, " ").trim();
  if (!trimmed) return [];
  const lower = trimmed.toLowerCase();
  for (const group of PROFILE_SKILL_ALIASES) {
    if (group.aliases.includes(lower) || group.canonical.toLowerCase() === lower) {
      return [...new Set([group.canonical, ...group.aliases])];
    }
  }
  return [trimmed];
}

export function canonicalSkillDisplay(raw: string): string {
  const trimmed = raw.replace(/\s+/g, " ").trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  for (const group of PROFILE_SKILL_ALIASES) {
    if (group.aliases.includes(lower) || group.canonical.toLowerCase() === lower) {
      return group.canonical;
    }
  }
  return trimmed;
}

export interface ParsedSkillList {
  rawEntries: string[];
  unique: Array<{ display: string; key: string; aliases: string[] }>;
  duplicates: string[];
}

export function parseSkillList(raw: string): ParsedSkillList {
  const rawEntries = raw
    .split(/[,;|\n•·]+/)
    .map((entry) => entry.replace(/^[-*]\s*/, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const unique: Array<{ display: string; key: string; aliases: string[] }> = [];
  const duplicates: string[] = [];

  for (const entry of rawEntries) {
    const key = normalizeSkillKey(entry);
    if (!key) continue;
    if (seen.has(key)) {
      duplicates.push(entry);
      continue;
    }
    seen.add(key);
    unique.push({
      display: entry,
      key,
      aliases: getSkillAliases(entry),
    });
  }

  return { rawEntries, unique, duplicates };
}

export function getRoleAliases(role: string): string[] {
  const clean = role.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const lower = clean.toLowerCase();
  const matches = new Set<string>([clean]);

  // Strip common seniority prefixes so "Senior Frontend Developer" still matches "Frontend Developer"
  const stripped = clean
    .replace(/^(?:junior|jr\.?|associate|entry[- ]level|mid[- ]level|senior|sr\.?|lead|staff|principal)\s+/i, "")
    .trim();
  if (stripped && stripped.toLowerCase() !== lower) {
    matches.add(stripped);
  }

  for (const group of ROLE_ALIAS_GROUPS) {
    if (
      group.some(
        (alias) =>
          alias === lower ||
          alias === stripped.toLowerCase() ||
          containsWholeTerm(lower, alias)
      )
    ) {
      for (const alias of group) matches.add(alias);
    }
  }
  return [...matches];
}

export function textMentionsRole(haystack: string, role: string): string | null {
  if (!haystack.trim() || !role.trim()) return null;
  for (const alias of getRoleAliases(role)) {
    if (containsWholeTerm(haystack, alias)) return alias;
  }
  return null;
}

export function flattenResumeEvidence(resume?: ResumeData | null): {
  fullText: string;
  workAndProjectsText: string;
  skills: string[];
} {
  if (!resume) {
    return { fullText: "", workAndProjectsText: "", skills: [] };
  }
  const workParts: string[] = [];
  for (const exp of resume.experience) {
    workParts.push([exp.role, exp.company, ...exp.bullets].filter(Boolean).join(" "));
  }
  for (const proj of resume.projects) {
    workParts.push([proj.name, proj.techStack, ...proj.bullets].filter(Boolean).join(" "));
  }
  const skills = resume.skills.flatMap((g) => g.items).filter(Boolean);
  const workAndProjectsText = workParts.join("\n");
  const fullText = [
    resume.personalInfo.role,
    resume.summary,
    workAndProjectsText,
    skills.join(", "),
  ]
    .filter(Boolean)
    .join("\n");
  return { fullText, workAndProjectsText, skills };
}

function findVerifiedSkillsInText(
  haystack: string,
  verifiedSkillPool: Array<{ display: string; aliases: string[] }>
): string[] {
  if (!haystack.trim()) return [];
  const found: string[] = [];
  const seen = new Set<string>();
  for (const skill of verifiedSkillPool) {
    const key = normalizeSkillKey(skill.display);
    if (seen.has(key)) continue;
    if (skill.aliases.some((alias) => containsWholeTerm(haystack, alias))) {
      seen.add(key);
      found.push(skill.display);
    }
  }
  return found;
}

function findAnyKnownToolInText(
  haystack: string,
  extraSkills: Array<{ display: string; aliases: string[] }>
): string | null {
  for (const skill of extraSkills) {
    if (skill.aliases.some((alias) => containsWholeTerm(haystack, alias))) {
      return skill.display;
    }
  }
  for (const group of PROFILE_SKILL_ALIASES) {
    if (group.aliases.some((alias) => containsWholeTerm(haystack, alias))) {
      return group.canonical;
    }
  }
  return null;
}

function extractOpeningSentence(text: string): string {
  const firstLine = text.trim().split(/\n+/)[0] ?? "";
  const match = firstLine.match(/^(.+?[.!?])(?:\s|$)/);
  return (match ? match[1] : firstLine).trim();
}

function countWords(text: string): number {
  const words = text.trim().match(/[A-Za-z0-9+#.-]+/g);
  return words ? words.length : 0;
}

function findConcreteExamplePhrase(
  aboutText: string,
  experienceText: string
): string | null {
  if (!aboutText.trim()) return null;
  for (const pattern of CONCRETE_EXAMPLE_PATTERNS) {
    const m = aboutText.match(pattern);
    if (m) {
      const phrase = m[0].trim().replace(/[,;:\s]+$/, "");
      // Avoid false positives on generic "focused on building clean user interfaces"
      if (
        !/^(?:built|building|designed|created)\s+(?:clean|modern|good|great|scalable|reliable)\s+(?:user interfaces|code|apps?|software|web applications?)$/i.test(
          phrase
        )
      ) {
        return phrase.slice(0, 90);
      }
    }
  }
  // Check if About references a specific project/company named in experience
  const namedEntities = experienceText.match(
    /(?:—|–|-)\s*([A-Z][A-Za-z0-9]+(?:\s+[A-Z][A-Za-z0-9]+){0,3})/g
  );
  if (namedEntities) {
    for (const raw of namedEntities) {
      const entity = raw.replace(/^[—–-\s]+/, "").trim();
      if (entity.length >= 4 && containsWholeTerm(aboutText, entity)) {
        return entity;
      }
    }
  }
  return null;
}

function findResultPhrase(text: string): string | null {
  if (!text.trim()) return null;
  for (const pattern of RESULT_PATTERNS) {
    const match = text.match(pattern);
    if (match) return match[0].trim().slice(0, 100);
  }
  return null;
}

function countDistinctContributions(experienceText: string): number {
  const rawLines = experienceText
    .split(/\n+/)
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);

  // Separate header lines ("Role — Company/Project") from contribution sentences/bullets
  const contributions: string[] = [];
  for (const line of rawLines) {
    const isHeaderOnly =
      line.length <= 75 &&
      !ACTION_VERB_RE.test(line) &&
      /[—–\-|@]/.test(line);
    if (isHeaderOnly) continue;

    // Split multi-sentence paragraphs into distinct action statements
    const sentences = line
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 20);
    for (const sentence of sentences) {
      if (ACTION_VERB_RE.test(sentence) || findResultPhrase(sentence)) {
        contributions.push(sentence);
      }
    }
  }

  return new Set(contributions.map((c) => c.toLowerCase())).size;
}

function extractJobKeywordSuggestions(
  jobDescription: string,
  profileText: string
): string[] {
  if (!jobDescription.trim()) return [];
  const missing: string[] = [];
  for (const group of PROFILE_SKILL_ALIASES) {
    const inJd = group.aliases.some((alias) =>
      containsWholeTerm(jobDescription, alias)
    );
    if (!inJd) continue;
    const inProfile = group.aliases.some((alias) =>
      containsWholeTerm(profileText, alias)
    );
    if (!inProfile) missing.push(group.canonical);
  }
  return missing.slice(0, 8);
}

function makeCheck(
  params: Omit<ProfileCheckResult, "points" | "maxPoints"> & {
    confirmations?: Record<string, boolean>;
  }
): ProfileCheckResult {
  const { confirmations, ...rest } = params;
  const override =
    rest.subjective && confirmations && Object.hasOwn(confirmations, rest.id)
      ? confirmations[rest.id]
      : undefined;
  const passed = override !== undefined ? override : rest.passed;
  const reason =
    override === true && !rest.passed
      ? `${rest.reason} Confirmed by you.`
      : override === false && rest.passed
        ? "Marked as not supported by you — add a clearer example."
        : rest.reason;
  return {
    ...rest,
    passed,
    evidenceOverride: override,
    reason,
    points: passed ? CHECK_POINTS : 0,
    maxPoints: CHECK_POINTS,
  };
}

function getEffectiveStatus(
  status: SectionStatus,
  text: string
): "supplied" | "empty" | "skipped" {
  if (status === "skipped") return "skipped";
  if (status === "empty") return "empty";
  return text.trim().length > 0 ? "supplied" : "empty";
}

function zeroArea(
  key: ProfileAreaKey,
  sectionKey: ProfileSectionKey,
  label: string,
  status: "empty" | "skipped",
  checkDefs: Array<{ id: string; label: string }>,
  writingPrompt?: string
): ProfileAreaScore {
  const checks: ProfileCheckResult[] = checkDefs.map((def) => ({
    id: def.id,
    area: key,
    label: def.label,
    passed: false,
    points: 0,
    maxPoints: CHECK_POINTS,
    reason:
      status === "skipped"
        ? "Skipped for now — not rated."
        : "Marked as missing on your profile (0 points).",
  }));
  return {
    key,
    sectionKey,
    label,
    status,
    earned: 0,
    possible: checkDefs.length * CHECK_POINTS,
    checks,
    writingPrompt: status === "empty" ? writingPrompt : undefined,
  };
}

/**
 * Pure, deterministic, versioned profile scorer for LinkedIn and Naukri.
 * Calling this on original and edited drafts guarantees reproducible deltas.
 */
export function scoreProfile(
  draft: ProfileReviewDraft,
  options: ScoreProfileOptions = {}
): ProfileScoreResult {
  const resumeEvidence = flattenResumeEvidence(options.confirmedResume);
  const confirmations = options.evidenceConfirmations;
  const labels = PLATFORM_LABELS[draft.platform];

  const headlineStatus = getEffectiveStatus(
    draft.sectionStatus.headline,
    draft.headline
  );
  const aboutStatus = getEffectiveStatus(draft.sectionStatus.about, draft.about);
  const skillsStatus = getEffectiveStatus(draft.sectionStatus.skills, draft.skills);
  const experienceStatus = getEffectiveStatus(
    draft.sectionStatus.experience,
    draft.experience
  );
  const prefText = `${draft.desiredRole} ${draft.locationPreference}`.trim();
  const prefStatus =
    draft.platform === "naukri"
      ? getEffectiveStatus(draft.sectionStatus.preferences, prefText)
      : "supplied";

  const headlineText = headlineStatus === "supplied" ? draft.headline.trim() : "";
  const aboutText = aboutStatus === "supplied" ? draft.about.trim() : "";
  const skillsText = skillsStatus === "supplied" ? draft.skills.trim() : "";
  const experienceText =
    experienceStatus === "supplied" ? draft.experience.trim() : "";
  const desiredRoleText =
    prefStatus === "supplied" ? draft.desiredRole.trim() : "";
  const locationText =
    prefStatus === "supplied" ? draft.locationPreference.trim() : "";

  const parsedSkills = parseSkillList(skillsText);

  // Confirmed work/project evidence NEVER includes targetRole or jobDescription alone.
  const workEvidenceText = [experienceText, resumeEvidence.workAndProjectsText]
    .filter(Boolean)
    .join("\n");
  const roleConfirmationPool = [
    experienceText,
    aboutText,
    resumeEvidence.fullText,
  ]
    .filter(Boolean)
    .join("\n");

  const verifiedSkillMap = new Map<string, { display: string; aliases: string[] }>();
  for (const s of parsedSkills.unique) {
    verifiedSkillMap.set(s.key, { display: s.display, aliases: s.aliases });
  }
  for (const s of resumeEvidence.skills) {
    const key = normalizeSkillKey(s);
    if (key && !verifiedSkillMap.has(key)) {
      verifiedSkillMap.set(key, { display: s, aliases: getSkillAliases(s) });
    }
  }
  for (const group of PROFILE_SKILL_ALIASES) {
    if (
      workEvidenceText &&
      group.aliases.some((alias) => containsWholeTerm(workEvidenceText, alias))
    ) {
      const key = group.canonical.toLowerCase();
      if (!verifiedSkillMap.has(key)) {
        verifiedSkillMap.set(key, {
          display: group.canonical,
          aliases: [...group.aliases],
        });
      }
    }
  }
  const verifiedSkills = [...verifiedSkillMap.values()];

  // Work-backed skill pool (specifically backed by experience/projects or saved resume work)
  const workBackedSkills = verifiedSkills.filter((skill) =>
    skill.aliases.some((alias) => containsWholeTerm(workEvidenceText, alias))
  );

  const targetRole = draft.targetRole.trim();
  const roleConfirmedInEvidence = Boolean(
    targetRole && textMentionsRole(roleConfirmationPool, targetRole)
  );

  const areas: ProfileAreaScore[] = [];

  if (draft.platform === "linkedin") {
    // 1. Headline (20 pts = 4 checks)
    if (headlineStatus !== "supplied") {
      areas.push(
        zeroArea(
          "headline",
          "headline",
          labels.headline,
          headlineStatus,
          [
            { id: "li-headline-present", label: "Headline supplied" },
            { id: "li-headline-role", label: "Names confirmed target role" },
            { id: "li-headline-skill", label: "Mentions a verified skill" },
            { id: "li-headline-concise", label: "Concise single line (≤ 120 chars)" },
          ],
          "Write one concise line naming your target role and 1–2 verified skills (for example: Frontend Developer | React, TypeScript)."
        )
      );
    } else {
      const headlineRoleMatch = textMentionsRole(headlineText, targetRole);
      const headlineVerifiedSkills = findVerifiedSkillsInText(
        headlineText,
        verifiedSkills
      );
      const isSingleLine = !headlineText.includes("\n");
      const isConcise = isSingleLine && headlineText.length <= 120;
      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "li-headline-present",
          area: "headline",
          label: "Headline supplied",
          passed: true,
          reason: "Headline text is present.",
        }),
        makeCheck({
          id: "li-headline-role",
          area: "headline",
          label: "Names confirmed target role",
          passed: Boolean(headlineRoleMatch && roleConfirmedInEvidence),
          matchedPhrase: headlineRoleMatch ?? undefined,
          reason: !headlineRoleMatch
            ? `Name "${targetRole}" in your headline.`
            : !roleConfirmedInEvidence
              ? `"${headlineRoleMatch}" appears in your headline, but needs backing in Experience, Projects, About, or a saved resume.`
              : `Names confirmed role "${headlineRoleMatch}".`,
        }),
        makeCheck({
          id: "li-headline-skill",
          area: "headline",
          label: "Mentions a verified skill",
          passed: headlineVerifiedSkills.length > 0,
          matchedPhrase: headlineVerifiedSkills[0],
          reason:
            headlineVerifiedSkills.length > 0
              ? `Highlights verified skill "${headlineVerifiedSkills[0]}".`
              : "Include at least one skill backed by your Skills, Experience, or saved resume.",
        }),
        makeCheck({
          id: "li-headline-concise",
          area: "headline",
          label: "Concise single line (≤ 120 chars)",
          passed: isConcise,
          reason: isConcise
            ? `Single line (${headlineText.length} / 120 characters).`
            : !isSingleLine
              ? "Keep your headline on a single line."
              : `Shorten headline from ${headlineText.length} to 120 characters or fewer.`,
        }),
      ];
      areas.push({
        key: "headline",
        sectionKey: "headline",
        label: labels.headline,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 20,
        checks,
      });
    }

    // 2. About (20 pts = 4 checks)
    if (aboutStatus !== "supplied") {
      areas.push(
        zeroArea(
          "about",
          "about",
          labels.about,
          aboutStatus,
          [
            { id: "li-about-present", label: "About section supplied" },
            { id: "li-about-skill", label: "Names a relevant verified skill" },
            { id: "li-about-example", label: "Includes a concrete work or project example" },
            { id: "li-about-opening", label: "Short opening sentence (≤ 25 words)" },
          ],
          "Write 2–3 short sentences starting with your role, one concrete project or work highlight, and the tools you used."
        )
      );
    } else {
      const aboutSkills = findVerifiedSkillsInText(aboutText, verifiedSkills);
      const examplePhrase = findConcreteExamplePhrase(aboutText, workEvidenceText);
      const opening = extractOpeningSentence(aboutText);
      const openingWords = countWords(opening);
      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "li-about-present",
          area: "about",
          label: "About section supplied",
          passed: true,
          reason: "About summary is present.",
        }),
        makeCheck({
          id: "li-about-skill",
          area: "about",
          label: "Names a relevant verified skill",
          passed: aboutSkills.length > 0,
          matchedPhrase: aboutSkills[0],
          reason:
            aboutSkills.length > 0
              ? `Mentions verified skill "${aboutSkills[0]}".`
              : "Mention at least one verified skill from your profile or saved resume.",
        }),
        makeCheck({
          id: "li-about-example",
          area: "about",
          label: "Includes a concrete work or project example",
          passed: Boolean(examplePhrase),
          subjective: true,
          matchedPhrase: examplePhrase ?? undefined,
          confirmations,
          reason: examplePhrase
            ? `Matched work/project phrase: "${examplePhrase}".`
            : "Reference one specific project, product, or delivery from your work.",
        }),
        makeCheck({
          id: "li-about-opening",
          area: "about",
          label: "Short opening sentence (≤ 25 words)",
          passed: openingWords > 0 && openingWords <= 25,
          matchedPhrase: opening.slice(0, 120),
          reason:
            openingWords <= 25
              ? `Opening sentence is ${openingWords} words (≤ 25).`
              : `Tighten the opening sentence from ${openingWords} words to 25 words or fewer.`,
        }),
      ];
      areas.push({
        key: "about",
        sectionKey: "about",
        label: labels.about,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 20,
        checks,
      });
    }

    // 3. Skills (20 pts = 4 checks)
    if (skillsStatus !== "supplied") {
      areas.push(
        zeroArea(
          "skills",
          "skills",
          labels.skills,
          skillsStatus,
          [
            { id: "li-skills-present", label: "Skills supplied" },
            { id: "li-skills-min-three", label: "At least three unique skills" },
            { id: "li-skills-no-duplicates", label: "No duplicate entries" },
            { id: "li-skills-backed", label: "At least one skill backed by work or projects" },
          ],
          "List at least 3 distinct skills you have used in projects or work, separated by commas."
        )
      );
    } else {
      const backedSkills = parsedSkills.unique.filter((s) =>
        s.aliases.some((alias) => containsWholeTerm(workEvidenceText, alias))
      );
      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "li-skills-present",
          area: "skills",
          label: "Skills supplied",
          passed: parsedSkills.rawEntries.length > 0,
          reason: `${parsedSkills.rawEntries.length} skill ${parsedSkills.rawEntries.length === 1 ? "entry" : "entries"} supplied.`,
        }),
        makeCheck({
          id: "li-skills-min-three",
          area: "skills",
          label: "At least three unique skills",
          passed: parsedSkills.unique.length >= 3,
          reason:
            parsedSkills.unique.length >= 3
              ? `${parsedSkills.unique.length} unique skills listed.`
              : `Add ${3 - parsedSkills.unique.length} more distinct ${3 - parsedSkills.unique.length === 1 ? "skill" : "skills"} (currently ${parsedSkills.unique.length}).`,
        }),
        makeCheck({
          id: "li-skills-no-duplicates",
          area: "skills",
          label: "No duplicate entries",
          passed:
            parsedSkills.rawEntries.length > 0 &&
            parsedSkills.duplicates.length === 0,
          reason:
            parsedSkills.duplicates.length === 0
              ? "No duplicate or alias-repeated skills found."
              : `Remove duplicate entries: ${parsedSkills.duplicates.join(", ")}.`,
        }),
        makeCheck({
          id: "li-skills-backed",
          area: "skills",
          label: "At least one skill backed by work or projects",
          passed: backedSkills.length > 0,
          matchedPhrase: backedSkills[0]?.display,
          reason:
            backedSkills.length > 0
              ? `Backed by experience/projects: ${backedSkills.slice(0, 3).map((s) => s.display).join(", ")}.`
              : "Show at least one listed skill inside your Experience, Projects, or selected resume.",
        }),
      ];
      areas.push({
        key: "skills",
        sectionKey: "skills",
        label: labels.skills,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 20,
        checks,
      });
    }

    // 4. Experience or projects (30 pts = 6 checks)
    const expLabel = draft.useProjects ? labels.projectsLabel : labels.experience;
    if (experienceStatus !== "supplied") {
      areas.push(
        zeroArea(
          "experience",
          "experience",
          expLabel,
          experienceStatus,
          [
            { id: "li-exp-present", label: `${expLabel} supplied` },
            { id: "li-exp-named", label: "Names the project or role" },
            { id: "li-exp-action", label: "Describes a concrete action" },
            { id: "li-exp-tool", label: "Identifies a tool or method" },
            { id: "li-exp-result", label: "States a measurable or qualitative result" },
            { id: "li-exp-second", label: "Includes a second distinct contribution" },
          ],
          draft.useProjects
            ? "Describe 1–2 projects with the project name, what you built, tools used, and the outcome."
            : "Add your recent role or project name, what you built, tools used, and at least one concrete outcome."
        )
      );
    } else {
      const namedMatch =
        experienceText.match(ROLE_OR_PROJECT_HEADER_RE)?.[0]?.trim() ||
        experienceText.match(ROLE_IN_SENTENCE_RE)?.[0];
      const actionMatch = experienceText.match(ACTION_VERB_RE)?.[0];
      const toolMatch = findAnyKnownToolInText(experienceText, verifiedSkills);
      const resultMatch = findResultPhrase(experienceText);
      const contributionCount = countDistinctContributions(experienceText);

      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "li-exp-present",
          area: "experience",
          label: `${expLabel} supplied`,
          passed: true,
          reason: `${expLabel} text is present.`,
        }),
        makeCheck({
          id: "li-exp-named",
          area: "experience",
          label: "Names the project or role",
          passed: Boolean(namedMatch),
          matchedPhrase: namedMatch?.slice(0, 80),
          reason: namedMatch
            ? `Identifies role or project ("${namedMatch.slice(0, 60)}").`
            : "Include your role title or project name.",
        }),
        makeCheck({
          id: "li-exp-action",
          area: "experience",
          label: "Describes a concrete action",
          passed: Boolean(actionMatch),
          matchedPhrase: actionMatch,
          reason: actionMatch
            ? `Uses concrete action verb "${actionMatch}".`
            : "Start a line with what you built, designed, tested, or delivered.",
        }),
        makeCheck({
          id: "li-exp-tool",
          area: "experience",
          label: "Identifies a tool or method",
          passed: Boolean(toolMatch),
          matchedPhrase: toolMatch ?? undefined,
          reason: toolMatch
            ? `Names tool or method "${toolMatch}".`
            : "Name the specific framework, language, or method you used.",
        }),
        makeCheck({
          id: "li-exp-result",
          area: "experience",
          label: "States a measurable or qualitative result",
          passed: Boolean(resultMatch),
          subjective: true,
          matchedPhrase: resultMatch ?? undefined,
          confirmations,
          reason: resultMatch
            ? `Matched outcome phrase: "${resultMatch}".`
            : "Add what changed for users or the team (qualitative outcomes count too).",
        }),
        makeCheck({
          id: "li-exp-second",
          area: "experience",
          label: "Includes a second distinct contribution",
          passed: contributionCount >= 2,
          reason:
            contributionCount >= 2
              ? `Found ${contributionCount} distinct contributions.`
              : "Add a second bullet or project highlight showing another contribution.",
        }),
      ];
      areas.push({
        key: "experience",
        sectionKey: "experience",
        label: expLabel,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 30,
        checks,
      });
    }

    // 5. Role focus (10 pts = 2 checks across supplied text)
    const headlineBackedSkill =
      headlineText && workBackedSkills.length > 0
        ? findVerifiedSkillsInText(headlineText, workBackedSkills)[0] ?? null
        : null;
    const roleInAbout = aboutText ? textMentionsRole(aboutText, targetRole) : null;

    const focusSkipped =
      aboutStatus === "skipped" ||
      headlineStatus === "skipped" ||
      experienceStatus === "skipped";

    if (focusSkipped) {
      const checks: ProfileCheckResult[] = [
        aboutStatus === "skipped"
          ? {
              id: "li-focus-role-in-summary",
              area: "roleFocus",
              label: "Target role appears in About",
              passed: false,
              points: 0,
              maxPoints: CHECK_POINTS,
              reason: "About is skipped or unseen — not graded yet.",
            }
          : makeCheck({
              id: "li-focus-role-in-summary",
              area: "roleFocus",
              label: "Target role appears in About",
              passed: Boolean(roleInAbout),
              matchedPhrase: roleInAbout ?? undefined,
              reason: roleInAbout
                ? `About reinforces "${roleInAbout}".`
                : `Mention "${targetRole}" in your About section to reinforce role focus.`,
            }),
        headlineStatus === "skipped" || experienceStatus === "skipped"
          ? {
              id: "li-focus-headline-skill-backed",
              area: "roleFocus",
              label: "Headline skill is backed by experience",
              passed: false,
              points: 0,
              maxPoints: CHECK_POINTS,
              reason:
                "Headline or Experience is skipped or unseen — not graded yet.",
            }
          : makeCheck({
              id: "li-focus-headline-skill-backed",
              area: "roleFocus",
              label: "Headline skill is backed by experience",
              passed: Boolean(headlineBackedSkill),
              matchedPhrase: headlineBackedSkill ?? undefined,
              reason: headlineBackedSkill
                ? `Headline skill "${headlineBackedSkill}" is backed by experience/projects.`
                : "Include a skill in your headline that is also demonstrated in your experience or projects.",
            }),
      ];
      areas.push({
        key: "roleFocus",
        sectionKey: "headline",
        label: labels.roleFocusArea,
        status: "skipped",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 10,
        checks,
      });
    } else {
      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "li-focus-role-in-summary",
          area: "roleFocus",
          label: "Target role appears in About",
          passed: Boolean(roleInAbout),
          matchedPhrase: roleInAbout ?? undefined,
          reason: roleInAbout
            ? `About reinforces "${roleInAbout}".`
            : `Mention "${targetRole}" in your About section to reinforce role focus.`,
        }),
        makeCheck({
          id: "li-focus-headline-skill-backed",
          area: "roleFocus",
          label: "Headline skill is backed by experience",
          passed: Boolean(headlineBackedSkill),
          matchedPhrase: headlineBackedSkill ?? undefined,
          reason: headlineBackedSkill
            ? `Headline skill "${headlineBackedSkill}" is backed by experience/projects.`
            : "Include a skill in your headline that is also demonstrated in your experience or projects.",
        }),
      ];
      areas.push({
        key: "roleFocus",
        sectionKey: "headline",
        label: labels.roleFocusArea,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 10,
        checks,
      });
    }
  } else {
    // ================= NAUKRI (20 checks × 5 = 100 pts) =================

    // 1. Resume headline (15 pts = 3 checks)
    if (headlineStatus !== "supplied") {
      areas.push(
        zeroArea(
          "headline",
          "headline",
          labels.headline,
          headlineStatus,
          [
            { id: "nk-headline-present", label: "Resume headline supplied" },
            { id: "nk-headline-role", label: "Names confirmed target role" },
            { id: "nk-headline-skill", label: "Mentions a verified skill" },
          ],
          "Write a clear Naukri resume headline naming your target role and 2–3 confirmed core skills."
        )
      );
    } else {
      const headlineRoleMatch = textMentionsRole(headlineText, targetRole);
      const headlineSkills = findVerifiedSkillsInText(headlineText, verifiedSkills);
      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "nk-headline-present",
          area: "headline",
          label: "Resume headline supplied",
          passed: true,
          reason: "Resume headline text is present.",
        }),
        makeCheck({
          id: "nk-headline-role",
          area: "headline",
          label: "Names confirmed target role",
          passed: Boolean(headlineRoleMatch && roleConfirmedInEvidence),
          matchedPhrase: headlineRoleMatch ?? undefined,
          reason: !headlineRoleMatch
            ? `Name "${targetRole}" in your Naukri resume headline.`
            : !roleConfirmedInEvidence
              ? `"${headlineRoleMatch}" needs backing in Employment, Projects, Summary, or a saved resume.`
              : `Names confirmed role "${headlineRoleMatch}".`,
        }),
        makeCheck({
          id: "nk-headline-skill",
          area: "headline",
          label: "Mentions a verified skill",
          passed: headlineSkills.length > 0,
          matchedPhrase: headlineSkills[0],
          reason:
            headlineSkills.length > 0
              ? `Highlights verified skill "${headlineSkills[0]}".`
              : "Add a confirmed skill from your Key skills or Employment.",
        }),
      ];
      areas.push({
        key: "headline",
        sectionKey: "headline",
        label: labels.headline,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 15,
        checks,
      });
    }

    // 2. Profile summary (15 pts = 3 checks)
    if (aboutStatus !== "supplied") {
      areas.push(
        zeroArea(
          "about",
          "about",
          labels.about,
          aboutStatus,
          [
            { id: "nk-summary-present", label: "Profile summary supplied" },
            { id: "nk-summary-skill", label: "Names a relevant verified skill" },
            { id: "nk-summary-example", label: "Includes a concrete work or project example" },
          ],
          "Write a 2–3 sentence Naukri profile summary naming your target role, verified stack, and one concrete project."
        )
      );
    } else {
      const summarySkills = findVerifiedSkillsInText(aboutText, verifiedSkills);
      const examplePhrase = findConcreteExamplePhrase(aboutText, workEvidenceText);
      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "nk-summary-present",
          area: "about",
          label: "Profile summary supplied",
          passed: true,
          reason: "Profile summary is present.",
        }),
        makeCheck({
          id: "nk-summary-skill",
          area: "about",
          label: "Names a relevant verified skill",
          passed: summarySkills.length > 0,
          matchedPhrase: summarySkills[0],
          reason:
            summarySkills.length > 0
              ? `Mentions verified skill "${summarySkills[0]}".`
              : "Include at least one confirmed skill in your Profile summary.",
        }),
        makeCheck({
          id: "nk-summary-example",
          area: "about",
          label: "Includes a concrete work or project example",
          passed: Boolean(examplePhrase),
          subjective: true,
          matchedPhrase: examplePhrase ?? undefined,
          confirmations,
          reason: examplePhrase
            ? `Matched work/project phrase: "${examplePhrase}".`
            : "Reference one specific project or work delivery in your Profile summary.",
        }),
      ];
      areas.push({
        key: "about",
        sectionKey: "about",
        label: labels.about,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 15,
        checks,
      });
    }

    // 3. Key skills (25 pts = 5 checks)
    if (skillsStatus !== "supplied") {
      areas.push(
        zeroArea(
          "skills",
          "skills",
          labels.skills,
          skillsStatus,
          [
            { id: "nk-skills-present", label: "Key skills supplied" },
            { id: "nk-skills-min-three", label: "At least three unique skills" },
            { id: "nk-skills-no-duplicates", label: "No duplicate entries" },
            { id: "nk-skills-backed", label: "At least one skill backed by work or projects" },
            { id: "nk-skills-top-three", label: "Confirmed target skill in the first three entries" },
          ],
          "List at least 3 distinct key skills with your strongest confirmed role skills in the first three positions."
        )
      );
    } else {
      const backedSkills = parsedSkills.unique.filter((s) =>
        s.aliases.some((alias) => containsWholeTerm(workEvidenceText, alias))
      );
      const topThree = parsedSkills.unique.slice(0, 3);
      const topThreeConfirmed = topThree.find((s) =>
        s.aliases.some((alias) => containsWholeTerm(workEvidenceText, alias))
      );
      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "nk-skills-present",
          area: "skills",
          label: "Key skills supplied",
          passed: parsedSkills.rawEntries.length > 0,
          reason: `${parsedSkills.rawEntries.length} key ${parsedSkills.rawEntries.length === 1 ? "skill" : "skills"} supplied.`,
        }),
        makeCheck({
          id: "nk-skills-min-three",
          area: "skills",
          label: "At least three unique skills",
          passed: parsedSkills.unique.length >= 3,
          reason:
            parsedSkills.unique.length >= 3
              ? `${parsedSkills.unique.length} unique skills listed.`
              : `Add ${3 - parsedSkills.unique.length} more distinct ${3 - parsedSkills.unique.length === 1 ? "skill" : "skills"}.`,
        }),
        makeCheck({
          id: "nk-skills-no-duplicates",
          area: "skills",
          label: "No duplicate entries",
          passed:
            parsedSkills.rawEntries.length > 0 &&
            parsedSkills.duplicates.length === 0,
          reason:
            parsedSkills.duplicates.length === 0
              ? "No duplicate or alias-repeated key skills found."
              : `Remove duplicates: ${parsedSkills.duplicates.join(", ")}.`,
        }),
        makeCheck({
          id: "nk-skills-backed",
          area: "skills",
          label: "At least one skill backed by work or projects",
          passed: backedSkills.length > 0,
          matchedPhrase: backedSkills[0]?.display,
          reason:
            backedSkills.length > 0
              ? `Backed by employment/projects: ${backedSkills.slice(0, 3).map((s) => s.display).join(", ")}.`
              : "Reference at least one listed key skill in your Employment, Projects, or selected resume.",
        }),
        makeCheck({
          id: "nk-skills-top-three",
          area: "skills",
          label: "Confirmed target skill in the first three entries",
          passed: Boolean(topThreeConfirmed),
          matchedPhrase: topThreeConfirmed?.display,
          reason: topThreeConfirmed
            ? `Confirmed skill "${topThreeConfirmed.display}" appears in your top three key skills.`
            : "Move a confirmed skill from your employment or projects into the first three Key skills.",
        }),
      ];
      areas.push({
        key: "skills",
        sectionKey: "skills",
        label: labels.skills,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 25,
        checks,
      });
    }

    // 4. Employment or projects (25 pts = 5 checks)
    const expLabel = draft.useProjects ? labels.projectsLabel : labels.experience;
    if (experienceStatus !== "supplied") {
      areas.push(
        zeroArea(
          "experience",
          "experience",
          expLabel,
          experienceStatus,
          [
            { id: "nk-exp-present", label: `${expLabel} supplied` },
            { id: "nk-exp-named", label: "Names the project or role" },
            { id: "nk-exp-action", label: "Describes a concrete action" },
            { id: "nk-exp-tool", label: "Identifies a tool or method" },
            { id: "nk-exp-result", label: "States a measurable or qualitative result" },
          ],
          draft.useProjects
            ? "Describe a project naming the title, what you built, tools used, and the outcome."
            : "Add your employment role, key actions, tools used, and one concrete result."
        )
      );
    } else {
      const namedMatch =
        experienceText.match(ROLE_OR_PROJECT_HEADER_RE)?.[0]?.trim() ||
        experienceText.match(ROLE_IN_SENTENCE_RE)?.[0];
      const actionMatch = experienceText.match(ACTION_VERB_RE)?.[0];
      const toolMatch = findAnyKnownToolInText(experienceText, verifiedSkills);
      const resultMatch = findResultPhrase(experienceText);
      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "nk-exp-present",
          area: "experience",
          label: `${expLabel} supplied`,
          passed: true,
          reason: `${expLabel} text is present.`,
        }),
        makeCheck({
          id: "nk-exp-named",
          area: "experience",
          label: "Names the project or role",
          passed: Boolean(namedMatch),
          matchedPhrase: namedMatch?.slice(0, 80),
          reason: namedMatch
            ? `Identifies role or project ("${namedMatch.slice(0, 60)}").`
            : "Include your role title or project name.",
        }),
        makeCheck({
          id: "nk-exp-action",
          area: "experience",
          label: "Describes a concrete action",
          passed: Boolean(actionMatch),
          matchedPhrase: actionMatch,
          reason: actionMatch
            ? `Uses concrete action verb "${actionMatch}".`
            : "Describe what you built, delivered, or improved.",
        }),
        makeCheck({
          id: "nk-exp-tool",
          area: "experience",
          label: "Identifies a tool or method",
          passed: Boolean(toolMatch),
          matchedPhrase: toolMatch ?? undefined,
          reason: toolMatch
            ? `Names tool or method "${toolMatch}".`
            : "Name the tools, stack, or methods used.",
        }),
        makeCheck({
          id: "nk-exp-result",
          area: "experience",
          label: "States a measurable or qualitative result",
          passed: Boolean(resultMatch),
          subjective: true,
          matchedPhrase: resultMatch ?? undefined,
          confirmations,
          reason: resultMatch
            ? `Matched outcome phrase: "${resultMatch}".`
            : "State a concrete result or qualitative improvement from this work.",
        }),
      ];
      areas.push({
        key: "experience",
        sectionKey: "experience",
        label: expLabel,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 25,
        checks,
      });
    }

    // 5. Desired role & preferences (20 pts = 4 checks)
    if (prefStatus !== "supplied") {
      areas.push(
        zeroArea(
          "roleFocus",
          "preferences",
          labels.roleFocusArea,
          prefStatus,
          [
            { id: "nk-pref-desired-role", label: "Desired role supplied" },
            { id: "nk-pref-matches-target", label: "Agrees with target role" },
            { id: "nk-pref-location", label: "Location or remote preference supplied" },
            { id: "nk-pref-role-in-summary", label: "Desired role reflected in summary" },
          ],
          "Set your desired role to match your target role and add your preferred city, hybrid, or remote option."
        )
      );
    } else {
      const agreesWithTarget = Boolean(
        desiredRoleText &&
          targetRole &&
          (textMentionsRole(desiredRoleText, targetRole) ||
            textMentionsRole(targetRole, desiredRoleText))
      );
      const reflectedInSummary = Boolean(
        desiredRoleText && aboutText && textMentionsRole(aboutText, desiredRoleText)
      );
      const checks: ProfileCheckResult[] = [
        makeCheck({
          id: "nk-pref-desired-role",
          area: "roleFocus",
          label: "Desired role supplied",
          passed: desiredRoleText.length >= 2,
          matchedPhrase: desiredRoleText || undefined,
          reason: desiredRoleText
            ? `Desired role set to "${desiredRoleText}".`
            : "Add your Naukri desired role.",
        }),
        makeCheck({
          id: "nk-pref-matches-target",
          area: "roleFocus",
          label: "Agrees with target role",
          passed: agreesWithTarget,
          reason: agreesWithTarget
            ? "Desired role aligns with your target role."
            : `Align desired role with "${targetRole || "your target role"}".`,
        }),
        makeCheck({
          id: "nk-pref-location",
          area: "roleFocus",
          label: "Location or remote preference supplied",
          passed: locationText.length >= 2,
          matchedPhrase: locationText || undefined,
          reason: locationText
            ? `Location preference: "${locationText}".`
            : "Add preferred cities or specify Remote / Hybrid.",
        }),
        aboutStatus === "skipped"
          ? {
              id: "nk-pref-role-in-summary",
              area: "roleFocus",
              label: "Desired role reflected in summary",
              passed: false,
              points: 0,
              maxPoints: CHECK_POINTS,
              reason: "Profile summary is skipped or unseen — not graded yet.",
            }
          : makeCheck({
              id: "nk-pref-role-in-summary",
              area: "roleFocus",
              label: "Desired role reflected in summary",
              passed: reflectedInSummary,
              matchedPhrase: reflectedInSummary ? desiredRoleText : undefined,
              reason: reflectedInSummary
                ? `Profile summary reflects "${desiredRoleText}".`
                : `Mention "${desiredRoleText || targetRole}" in your Profile summary.`,
            }),
      ];
      areas.push({
        key: "roleFocus",
        sectionKey: "preferences",
        label: labels.roleFocusArea,
        status: "rated",
        earned: checks.reduce((s, c) => s + c.points, 0),
        possible: 20,
        checks,
      });
    }
  }

  const allChecks = areas.flatMap((a) => a.checks);
  const hasSkippedArea = areas.some((a) => a.status === "skipped");
  const ratedAreas = areas.filter((a) => a.status !== "skipped");
  const ratedEarned = ratedAreas.reduce((sum, a) => sum + a.earned, 0);
  const ratedPossible = ratedAreas.reduce((sum, a) => sum + a.possible, 0);

  const profileCombinedText = [
    headlineText,
    aboutText,
    skillsText,
    experienceText,
    desiredRoleText,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    version: PROFILE_SCORE_VERSION,
    platform: draft.platform,
    totalScore: hasSkippedArea ? null : ratedEarned,
    ratedEarned,
    ratedPossible,
    isPartial: hasSkippedArea,
    areas,
    checks: allChecks,
    jobKeywordSuggestions: extractJobKeywordSuggestions(
      draft.jobDescription,
      profileCombinedText
    ),
    disclaimer:
      "Resumix profile score measures only the text you supplied against transparent rules. It makes no prediction about platform rankings, recruiter views, or hiring odds.",
  };
}

/**
 * Generates up to 3 deterministic, grounded rule-based edit suggestions so
 * the review screen works immediately without requiring an AI call.
 */
export function buildRuleSuggestions(
  draft: ProfileReviewDraft,
  score: ProfileScoreResult,
  confirmedResume?: ResumeData | null
): ProfileEditSuggestion[] {
  const suggestions: ProfileEditSuggestion[] = [];
  const resumeEvidence = flattenResumeEvidence(confirmedResume);
  const workText = [draft.experience, resumeEvidence.workAndProjectsText]
    .filter(Boolean)
    .join("\n");
  const parsedSkills = parseSkillList(draft.skills);
  const backedSkills = parsedSkills.unique.filter((s) =>
    s.aliases.some((alias) => containsWholeTerm(workText, alias))
  );
  const topSkill = backedSkills[0]?.display ?? parsedSkills.unique[0]?.display;
  const targetRole = draft.targetRole.trim();
  const roleConfirmed = Boolean(
    targetRole &&
      textMentionsRole(
        [draft.experience, draft.about, resumeEvidence.fullText].join("\n"),
        targetRole
      )
  );

  const failedIds = new Set(
    score.checks.filter((c) => !c.passed).map((c) => c.id)
  );

  // 1. Headline suggestion (when headline is supplied or empty and role/skill missing)
  if (
    draft.sectionStatus.headline !== "skipped" &&
    (failedIds.has("li-headline-role") ||
      failedIds.has("li-headline-skill") ||
      failedIds.has("nk-headline-role") ||
      failedIds.has("nk-headline-skill")) &&
    roleConfirmed &&
    topSkill
  ) {
    const secondSkill = backedSkills[1]?.display;
    const suggestedHeadline =
      draft.platform === "linkedin"
        ? `${targetRole} | ${topSkill}`
        : `${targetRole} | ${[topSkill, secondSkill].filter(Boolean).join(", ")}`;
    if (suggestedHeadline.trim() !== draft.headline.trim()) {
      suggestions.push({
        id: `rule-${draft.platform}-headline`,
        section: "headline",
        title: "Name your role in the headline",
        before: draft.headline.trim(),
        after: suggestedHeadline,
        reason: `Your experience backs up both ${targetRole} and ${topSkill}.`,
        evidence: workText.split(/\n+/)[0]?.slice(0, 140) || topSkill,
        source: "rule",
        fingerprint: computeSectionFingerprint(draft, "headline"),
      });
    }
  }

  // 2. Naukri top-3 Key skills ordering (deterministic reorder — zero new facts!)
  if (
    draft.platform === "naukri" &&
    draft.sectionStatus.skills === "supplied" &&
    failedIds.has("nk-skills-top-three") &&
    backedSkills.length > 0
  ) {
    const backedKeys = new Set(backedSkills.map((s) => s.key));
    const reordered = [
      ...parsedSkills.unique.filter((s) => backedKeys.has(s.key)),
      ...parsedSkills.unique.filter((s) => !backedKeys.has(s.key)),
    ]
      .map((s) => s.display)
      .join(", ");
    if (reordered !== draft.skills.trim()) {
      suggestions.push({
        id: "rule-naukri-skills-order",
        section: "skills",
        title: "Move confirmed skills into your top three",
        before: draft.skills.trim(),
        after: reordered,
        reason:
          "Put skills backed by your employment first so Naukri recruiters spot them immediately.",
        evidence: backedSkills.slice(0, 3).map((s) => s.display).join(", "),
        source: "rule",
        fingerprint: computeSectionFingerprint(draft, "skills"),
      });
    }
  }

  // 3. Duplicate skills cleanup (deterministic deduplication)
  if (
    draft.sectionStatus.skills === "supplied" &&
    (failedIds.has("li-skills-no-duplicates") ||
      failedIds.has("nk-skills-no-duplicates")) &&
    parsedSkills.duplicates.length > 0 &&
    suggestions.length < 3
  ) {
    const deduped = parsedSkills.unique.map((s) => s.display).join(", ");
    suggestions.push({
      id: `rule-${draft.platform}-skills-dedupe`,
      section: "skills",
      title: "Remove duplicate skills",
      before: draft.skills.trim(),
      after: deduped,
      reason: `Removed repeated entries (${parsedSkills.duplicates.join(", ")}) while keeping every unique skill.`,
      evidence: draft.skills.trim().slice(0, 140),
      source: "rule",
      fingerprint: computeSectionFingerprint(draft, "skills"),
    });
  }

  // 4. About / Profile summary concrete project opener (grounded strictly in supplied experience!)
  if (
    draft.sectionStatus.about !== "skipped" &&
    (failedIds.has("li-about-example") ||
      failedIds.has("li-about-skill") ||
      failedIds.has("nk-summary-example") ||
      failedIds.has("nk-pref-role-in-summary")) &&
    suggestions.length < 3
  ) {
    const projectLine = draft.experience
      .split(/\n+/)
      .map((l) => l.trim())
      .find((l) => ACTION_VERB_RE.test(l));
    if (projectLine) {
      const trimmedLine = projectLine.replace(/^[-•*]\s*/, "").replace(/\.$/, "");
      const lead =
        roleConfirmed && !textMentionsRole(trimmedLine, targetRole)
          ? `${targetRole} who ${trimmedLine.charAt(0).toLowerCase()}${trimmedLine.slice(1)}.`
          : `${trimmedLine}.`;
      const existingRest = draft.about
        .trim()
        .split(/(?<=[.!?])\s+/)
        .slice(1)
        .join(" ");
      const afterText = existingRest ? `${lead} ${existingRest}` : lead;
      if (afterText.trim() !== draft.about.trim()) {
        suggestions.push({
          id: `rule-${draft.platform}-about`,
          section: "about",
          title:
            draft.platform === "linkedin"
              ? "Open About with a concrete project"
              : "Lead Profile summary with your role and project",
          before: draft.about.trim(),
          after: afterText.trim(),
          reason:
            "Starting with a real project and tool from your work makes your summary specific right away.",
          evidence: projectLine.slice(0, 140),
          source: "rule",
          fingerprint: computeSectionFingerprint(draft, "about"),
        });
      }
    }
  }

  // 5. Missing stated result -> ask for the fact (NEVER invent numbers or outcomes!)
  if (
    draft.sectionStatus.experience === "supplied" &&
    (failedIds.has("li-exp-result") || failedIds.has("nk-exp-result")) &&
    suggestions.length < 3
  ) {
    const expLine = draft.experience.trim();
    suggestions.push({
      id: `rule-${draft.platform}-result`,
      section: "experience",
      title: "Show the result of your work",
      before: expLine,
      after: expLine,
      reason:
        "Add what changed for users or the team — qualitative outcomes count when exact numbers are unavailable.",
      evidence: expLine.split(/\n+/)[0]?.slice(0, 140) || "Experience section",
      missingFactPrompt:
        "What improved after you shipped this work (for example: fewer errors, faster checkout, or simpler handoffs)? Use Edit to add your real outcome.",
      source: "rule",
      fingerprint: computeSectionFingerprint(draft, "experience"),
    });
  }

  return suggestions.slice(0, 3);
}

/**
 * Computes exact per-area and total score deltas for previewing a suggestion.
 */
export function previewSuggestionDelta(
  draft: ProfileReviewDraft,
  baseScore: ProfileScoreResult,
  suggestion: Pick<ProfileEditSuggestion, "section" | "after">,
  options: ScoreProfileOptions = {}
): {
  nextScore: ProfileScoreResult;
  areaDeltas: Array<{ label: string; delta: number }>;
  totalDelta: number | null;
} {
  const nextDraft: ProfileReviewDraft = applySectionValue(
    draft,
    suggestion.section,
    suggestion.after
  );
  const nextScore = scoreProfile(nextDraft, options);
  const areaDeltas: Array<{ label: string; delta: number }> = [];
  for (let i = 0; i < nextScore.areas.length; i++) {
    const prev = baseScore.areas[i];
    const next = nextScore.areas[i];
    if (!prev || !next) continue;
    const diff = next.earned - prev.earned;
    if (diff !== 0) {
      areaDeltas.push({ label: next.label, delta: diff });
    }
  }
  const totalDelta =
    baseScore.totalScore !== null && nextScore.totalScore !== null
      ? nextScore.totalScore - baseScore.totalScore
      : null;
  return { nextScore, areaDeltas, totalDelta };
}

export function applySectionValue(
  draft: ProfileReviewDraft,
  section: ProfileSectionKey,
  value: string
): ProfileReviewDraft {
  if (section === "preferences") {
    const [desiredRole = draft.desiredRole, locationPreference = draft.locationPreference] =
      value.includes("|")
        ? value.split("|").map((s) => s.trim())
        : [value.trim(), draft.locationPreference];
    return {
      ...draft,
      desiredRole,
      locationPreference,
      sectionStatus: {
        ...draft.sectionStatus,
        preferences: "supplied",
      },
    };
  }
  return {
    ...draft,
    [section]: value,
    sectionStatus: {
      ...draft.sectionStatus,
      [section]: value.trim() ? "supplied" : draft.sectionStatus[section],
    },
  };
}

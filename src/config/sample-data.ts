/**
 * Clearly fictional sample text used strictly for optional preview/demo states.
 * Never rendered as a user's real ATS analysis result.
 */
export const SAMPLE_JOB_DESCRIPTION =
  "We are hiring a Full-Stack AI Engineer with production experience in TypeScript, React, Next.js, Python (FastAPI), PostgreSQL, Playwright/Jest testing, and GitHub Actions CI/CD to ship reliable AI-assisted web products.";

export const HERO_DEMO_REWRITE = {
  weakBullet:
    "Worked on document pages and helped with backend APIs and team deployments.",
  strongBullet:
    "Migrated enterprise document views to Next.js server rendering, cutting median page load time by 44% and lifting retention by 16%.",
  beforeScore: 64,
  afterScore: 89,
  matchedBefore: ["React", "TypeScript", "PostgreSQL"],
  matchedAfter: [
    "Next.js SSR",
    "React",
    "TypeScript",
    "FastAPI",
    "PostgreSQL",
    "Playwright CI",
  ],
} as const;

export const ATS_CHECKER_SAMPLE_PREVIEW = {
  sampleFileName: "Rohan_Deshmukh_Sample_Resume.pdf",
  jobDescription: SAMPLE_JOB_DESCRIPTION,
  overallScore: 86,
  matchLabel: "Sample preview",
  metrics: [
    { id: "keywords", label: "Keyword match", score: 82, tone: "accent" },
    { id: "formatting", label: "ATS formatting", score: 96, tone: "signal" },
    { id: "impact", label: "Quantified impact", score: 78, tone: "warn" },
  ] as const,
  missingKeywords: ["Observability", "Redis", "OpenTelemetry"],
  actionableFixes: [
    "Include concrete testing and CI/CD keywords from the target role description.",
    "Quantify latency, concurrency, or reliability scope on your earlier role.",
    "Keep section headings standard (Summary, Experience, Projects, Skills, Education).",
  ],
};

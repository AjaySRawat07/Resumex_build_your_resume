/**
 * Clearly fictional sample text used strictly for optional preview/demo states.
 * Never rendered as a user's real ATS analysis result.
 */
export const SAMPLE_JOB_DESCRIPTION =
  "We are hiring a Full-Stack Software Engineer with production experience in TypeScript, React, Next.js, PostgreSQL, automated testing, and cloud CI/CD deployments to build reliable customer-facing workflows.";

export const ATS_CHECKER_SAMPLE_PREVIEW = {
  sampleFileName: "Maya_Patel_Sample_Resume.pdf",
  jobDescription: SAMPLE_JOB_DESCRIPTION,
  overallScore: 86,
  matchLabel: "Sample Preview",
  metrics: [
    { id: "keywords", label: "Keyword Match", score: 82, tone: "indigo" },
    { id: "formatting", label: "ATS Formatting", score: 96, tone: "emerald" },
    { id: "impact", label: "Quantified Impact", score: 78, tone: "amber" },
  ] as const,
  missingKeywords: ["Playwright", "Observability", "Redis"],
  actionableFixes: [
    "Include concrete testing and CI/CD keywords from the target role description.",
    "Quantify scope (requests/sec, latency saved, or team size) on your second role.",
    "Keep section headings standard (Summary, Experience, Projects, Skills, Education).",
  ],
};

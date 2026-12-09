export const ATS_CHECKER_SAMPLE = {
  uploadedFileName: "Ajay_Singh_Rawat_FullStack_2026.pdf",
  jobDescription:
    "We are looking for a Full Stack Software Engineer with experience in React.js, Next.js, TypeScript, Node.js, PostgreSQL, Docker, and automated CI/CD deployments to build high-throughput web applications.",
  overallScore: 92,
  matchLabel: "Strong Match",
  metrics: [
    { id: "keywords", label: "Keyword Match", score: 91, tone: "indigo" },
    { id: "formatting", label: "ATS Formatting", score: 98, tone: "emerald" },
    { id: "impact", label: "Quantified Impact", score: 88, tone: "amber" },
  ] as const,
  actionableFixes: [
    "Highlight Kubernetes or Go microservices familiarity if applicable",
    "Keep SSR performance (45% speedup) and 100k+ req/hr scale upfront",
    "Add clickable portfolio & GitHub metrics directly in top header",
  ],
};

export const EDITOR_CUSTOMIZER_SAMPLE = {
  documentName: "Vaultize — Full Stack Engineer",
  atsScore: 92,
  jobDescription:
    "Seeking a Full Stack Software Engineer experienced in Next.js SSR, React.js, TypeScript, Node.js, PostgreSQL, Playwright testing, and automated GitHub Actions CI/CD pipelines.",
  missingKeywords: ["Kubernetes", "GraphQL", "Redis"],
  bulletBefore: "Built React components and APIs for the file-sharing platform",
  bulletSuggested:
    "Engineered 15+ reusable ReactJS components in TypeScript, cutting feature delivery time by 30% across 5+ enterprise client deployments.",
};

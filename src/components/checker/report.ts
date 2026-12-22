import { ATS_CHECKER_SAMPLE_PREVIEW } from "@/config/sample-data";
import type { RecommendedRole } from "@/server/ai/role-matcher";
import type { ScoreDetails } from "@/lib/scorecard";
import type { ResumeData } from "@/types/resume";

export interface ScanResult {
  report: AtsReportState;
  roles: RecommendedRole[];
  parsedResume?: ResumeData;
  warning?: string;
}
export interface ScanError {
  code: string;
  message: string;
}

export interface GuestAllowanceState {
  limit: number;
  used: number;
  remaining: number;
}

export interface AtsReportState extends Partial<ScoreDetails> {
  matchedKeywords?: string[];
  overallScore: number;
  keywordMatch: number;
  atsFormatting: number;
  quantifiedImpact: number;
  missingKeywords: string[];
  actionableFixes: string[];
  verdictLabel: string;
  isLiveScan: boolean;
}

const SAMPLE_REPORT_STATE: AtsReportState = {
  overallScore: ATS_CHECKER_SAMPLE_PREVIEW.overallScore,
  keywordMatch: ATS_CHECKER_SAMPLE_PREVIEW.metrics[0].score,
  atsFormatting: ATS_CHECKER_SAMPLE_PREVIEW.metrics[1].score,
  quantifiedImpact: ATS_CHECKER_SAMPLE_PREVIEW.metrics[2].score,
  missingKeywords: [...ATS_CHECKER_SAMPLE_PREVIEW.missingKeywords],
  actionableFixes: [...ATS_CHECKER_SAMPLE_PREVIEW.actionableFixes],
  verdictLabel: "Strong match",
  isLiveScan: false,
};

const SAMPLE_RECOMMENDED_ROLES: RecommendedRole[] = [
  {
    id: "frontend-developer",
    title: "Frontend Developer",
    matchScore: 84,
    summary:
      "Your experience with React, Next.js, and TypeScript aligns closely with Frontend Developer expectations, demonstrated by shipping responsive web interfaces and reusable UI components.",
    matchedSkills: ["React", "Next.js", "TypeScript", "Tailwind CSS"],
    targetJobDescription:
      "Frontend Developer responsible for building responsive, accessible web applications with React, Next.js, TypeScript, and Tailwind CSS, integrating REST APIs, and writing automated tests.",
  },
  {
    id: "backend-developer",
    title: "Backend Developer",
    matchScore: 79,
    summary:
      "Your experience with Node.js, PostgreSQL, and REST APIs aligns closely with Backend Developer responsibilities across data modeling, authentication, and service reliability.",
    matchedSkills: ["Node.js", "PostgreSQL", "REST APIs", "Prisma"],
    targetJobDescription:
      "Backend Developer to design and maintain scalable APIs, relational data models, authentication, and backend services using Node.js, Python, PostgreSQL, and Redis.",
  },
  {
    id: "full-stack-developer",
    title: "Full Stack Developer",
    matchScore: 88,
    summary:
      "Your end-to-end delivery across React, Next.js, Node.js, and PostgreSQL makes you a strong fit for Full Stack Developer roles owning features from schema to UI.",
    matchedSkills: ["React", "Next.js", "Node.js", "TypeScript", "PostgreSQL"],
    targetJobDescription:
      "Full Stack Developer to build and ship end-to-end features across React/Next.js frontend interfaces and Node.js/Python backend APIs with PostgreSQL and automated testing.",
  },
  {
    id: "devops-engineer",
    title: "DevOps Engineer",
    matchScore: 71,
    summary:
      "Your work automating CI/CD pipelines with GitHub Actions and maintaining Docker environments gives you a solid foundation for DevOps and deployment reliability workflows.",
    matchedSkills: ["Docker", "CI/CD", "GitHub Actions", "Observability"],
    targetJobDescription:
      "DevOps Engineer to automate CI/CD pipelines (GitHub Actions), containerize services with Docker and Kubernetes, and improve observability and cloud deployment reliability.",
  },
];

export const sample: ScanResult = {
  report: SAMPLE_REPORT_STATE,
  roles: SAMPLE_RECOMMENDED_ROLES,
};

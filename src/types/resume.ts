import { z } from "zod";

const DATA_IMAGE_URI_RE =
  /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;

export const MAX_AVATAR_DATA_URI_LENGTH = 150_000;
export const MAX_AVATAR_HTTPS_URL_LENGTH = 2048;

export const avatarUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === "") return true;
      if (DATA_IMAGE_URI_RE.test(val)) {
        return val.length <= MAX_AVATAR_DATA_URI_LENGTH;
      }
      if (val.length > MAX_AVATAR_HTTPS_URL_LENGTH) return false;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    {
      message:
        "Avatar must be a valid https:// URL or a PNG/JPG/WebP image under 110 KB.",
    }
  )
  .transform((val) => (val === "" ? undefined : val))
  .optional();

export const atsBreakdownSchema = z.object({
  keywordMatch: z.number().min(0).max(100),
  sectionCompleteness: z.number().min(0).max(100),
  quantifiedBullets: z.number().min(0).max(100),
  actionVerbs: z.number().min(0).max(100),
  lengthDensity: z.number().min(0).max(100),
  contactInfo: z.number().min(0).max(100),
  formattingSafety: z.number().min(0).max(100),
});

export const strictAtsFeedbackSchema = z.object({
  score: z.number().min(0).max(100),
  targeted: z.boolean().optional(),
  deterministicScore: z.number().min(0).max(100).optional(),
  semanticScore: z.number().min(0).max(100).optional(),
  keywordScore: z.number().min(0).max(100),
  formattingScore: z.number().min(0).max(100),
  impactScore: z.number().min(0).max(100),
  breakdown: atsBreakdownSchema.optional(),
  matchedKeywords: z.array(z.string().max(80)).max(50).optional(),
  missingKeywords: z.array(z.string().max(80)).max(50),
  fixes: z
    .array(
      z.object({
        section: z.string().max(80),
        issue: z.string().max(300),
        suggestion: z.string().max(500),
      })
    )
    .max(15)
    .optional(),
  actionableFixes: z.array(z.string().max(500)).max(15).optional(),
});

export type StrictAtsFeedback = z.infer<typeof strictAtsFeedbackSchema>;

// =============================================================================
// Shared ResumeData Model & Fictional Demo Seeds
// =============================================================================

export type ResumeSectionKey =
  | "summary"
  | "experience"
  | "projects"
  | "education"
  | "skills";

export const ALL_RESUME_SECTIONS: readonly ResumeSectionKey[] = [
  "summary",
  "experience",
  "projects",
  "education",
  "skills",
] as const;

export type DesignFontPairing = "template" | "sans" | "serif" | "editorial";
export type DesignFontSize = "compact" | "default" | "large";
export type DesignSpacing = "compact" | "default" | "relaxed";
export type DesignMargins = "narrow" | "default" | "wide";

export interface ResumeDesignConfig {
  accentColor?: string;
  fontPairing: DesignFontPairing;
  fontSize: DesignFontSize;
  spacing: DesignSpacing;
  margins: DesignMargins;
  hiddenSections: ResumeSectionKey[];
}

export const DEFAULT_RESUME_DESIGN: ResumeDesignConfig = {
  fontPairing: "template",
  fontSize: "default",
  spacing: "default",
  margins: "default",
  hiddenSections: [],
};

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export const resumeSectionKeySchema = z.enum([
  "summary",
  "experience",
  "projects",
  "education",
  "skills",
]);

export const resumeDesignConfigSchema = z.object({
  accentColor: z.string().regex(HEX_COLOR_PATTERN).optional(),
  fontPairing: z
    .enum(["template", "sans", "serif", "editorial"])
    .default("template"),
  fontSize: z.enum(["compact", "default", "large"]).default("default"),
  spacing: z.enum(["compact", "default", "relaxed"]).default("default"),
  margins: z.enum(["narrow", "default", "wide"]).default("default"),
  hiddenSections: z.array(resumeSectionKeySchema).max(5).default([]),
});

export function normalizeResumeDesign(
  raw: unknown,
  fallbackAccent?: string
): ResumeDesignConfig {
  const parsed = resumeDesignConfigSchema.safeParse(raw ?? {});
  if (parsed.success) {
    const uniqueHidden = Array.from(new Set(parsed.data.hiddenSections));
    return {
      ...parsed.data,
      accentColor: parsed.data.accentColor ?? fallbackAccent,
      hiddenSections: uniqueHidden,
    };
  }
  return {
    ...DEFAULT_RESUME_DESIGN,
    accentColor: fallbackAccent,
  };
}

export type OnboardingGoal =
  | "next-job"
  | "first-job"
  | "career-switch"
  | "freelance-exec";

export type ExperienceLevel = "entry" | "mid" | "senior" | "lead";

export interface PersonalInfo {
  fullName: string;
  role: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  avatarUrl?: string;
}

export interface ResumeExperience {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface ResumeProject {
  id: string;
  name: string;
  techStack: string;
  link: string;
  bullets: string[];
}

export interface ResumeEducation {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  gpa?: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
  level?: number;
}

export interface ResumeData {
  personalInfo: PersonalInfo;
  summary: string;
  experience: ResumeExperience[];
  projects: ResumeProject[];
  education: ResumeEducation[];
  skills: SkillGroup[];
  sectionOrder: ResumeSectionKey[];
}

export const resumeDataInputSchema = z.object({
  personalInfo: z.object({
    fullName: z.string().max(160),
    role: z.string().max(160),
    email: z.string().max(160),
    phone: z.string().max(60),
    location: z.string().max(160),
    linkedin: z.string().max(240),
    github: z.string().max(240),
    portfolio: z.string().max(240),
    avatarUrl: avatarUrlSchema,
  }),
  summary: z.string().max(2000),
  experience: z
    .array(
      z.object({
        id: z.string().max(80),
        company: z.string().max(160),
        role: z.string().max(160),
        location: z.string().max(160),
        startDate: z.string().max(60),
        endDate: z.string().max(60),
        bullets: z.array(z.string().max(800)).max(20),
      })
    )
    .max(20),
  projects: z
    .array(
      z.object({
        id: z.string().max(80),
        name: z.string().max(160),
        techStack: z.string().max(240),
        link: z.string().max(240),
        bullets: z.array(z.string().max(800)).max(15),
      })
    )
    .max(20),
  education: z
    .array(
      z.object({
        id: z.string().max(80),
        institution: z.string().max(200),
        degree: z.string().max(160),
        field: z.string().max(160),
        startDate: z.string().max(60),
        endDate: z.string().max(60),
        gpa: z.string().max(40).optional(),
      })
    )
    .max(10),
  skills: z
    .array(
      z.object({
        id: z.string().max(80),
        category: z.string().max(120),
        items: z.array(z.string().max(80)).max(40),
        level: z.number().int().min(10).max(100).optional(),
      })
    )
    .max(15),
  sectionOrder: z
    .array(z.enum(["summary", "experience", "projects", "education", "skills"]))
    .max(5),
});

export type PersonaKey =
  | "fullstack-engineer"
  | "frontend-engineer"
  | "backend-developer"
  | "product-manager"
  | "data-analyst";

export const PERSONA_SEEDS: Record<PersonaKey, ResumeData> = {
  "fullstack-engineer": {
    personalInfo: {
      fullName: "Rohan Deshmukh",
      role: "Full-Stack AI Engineer",
      email: "rohan.deshmukh@example.com",
      phone: "+1 (555) 014-8820",
      location: "Bengaluru / Remote (Sample Profile)",
      linkedin: "linkedin.com/in/rohan-deshmukh-demo",
      github: "github.com/rohan-deshmukh-demo",
      portfolio: "rohan-dev.example.com",
    },
    summary:
      "Full-Stack AI Engineer with 3+ years shipping production React, Next.js, TypeScript, Node.js, Python (FastAPI), and PostgreSQL web platforms. Experienced in SSR performance tuning, structured LLM workflows, automated Playwright/Jest testing, and GitHub Actions CI/CD.",
    experience: [
      {
        id: "demo-fse-exp-1",
        company: "CloudVault Systems",
        role: "Software Engineer — Full-Stack & Production",
        location: "Bengaluru, India",
        startDate: "2024",
        endDate: "Present",
        bullets: [
          "Migrated enterprise document views to Next.js server rendering, cutting median page load time by 44% and lifting retention by 16%.",
          "Built 18 reusable React + TypeScript UI primitives adopted across 4 client portals, shortening feature delivery time by 30%.",
          "Optimized FastAPI + PostgreSQL review pipelines to sustain 95,000+ requests/hour across 100+ concurrent users with zero downtime.",
          "Authored 180+ Playwright end-to-end and Jest unit checks in GitHub Actions, cutting deployment time by 58% and release defects by 40%.",
        ],
      },
      {
        id: "demo-fse-exp-2",
        company: "StackForge Labs",
        role: "Full-Stack Developer",
        location: "Remote",
        startDate: "2023",
        endDate: "2024",
        bullets: [
          "Shipped 6 full-stack TypeScript, Node.js, Express, and PostgreSQL web applications covering REST APIs and responsive UX.",
          "Integrated structured LLM document extraction with Zod output validation, reducing manual form entry time by 62%.",
        ],
      },
    ],
    projects: [
      {
        id: "demo-fse-proj-1",
        name: "BriefPilot — AI Spec & Docs Reviewer",
        techStack: "Next.js, TypeScript, Gemini API, PostgreSQL, Prisma, Tailwind CSS",
        link: "briefpilot.example.com",
        bullets: [
          "Built a schema-validated AI spec assistant with real-time diff reviews, vector PDF export, and automated CI checks.",
        ],
      },
      {
        id: "demo-fse-proj-2",
        name: "LedgerPulse — Smart Expense Tracker",
        techStack: "Next.js, TypeScript, Prisma, PostgreSQL, Docker",
        link: "ledgerpulse.example.com",
        bullets: [
          "Engineered automated receipt parsing and indexed PostgreSQL summaries serving 500+ records in under 190ms.",
        ],
      },
    ],
    education: [
      {
        id: "demo-fse-edu-1",
        institution: "Deccan Institute of Technology (Sample)",
        degree: "Master of Computer Applications (MCA)",
        field: "Distributed Systems & Applied AI",
        startDate: "2024",
        endDate: "2026",
        gpa: "8.9 / 10",
      },
      {
        id: "demo-fse-edu-2",
        institution: "Deccan State University (Sample)",
        degree: "Bachelor of Computer Applications (BCA)",
        field: "Software Engineering",
        startDate: "2020",
        endDate: "2023",
      },
    ],
    skills: [
      {
        id: "demo-fse-sk-1",
        category: "AI & Languages",
        items: ["Generative AI", "LLM Structured Output", "TypeScript", "JavaScript (ES6+)", "Python", "SQL"],
      },
      {
        id: "demo-fse-sk-2",
        category: "Frontend",
        items: ["React", "Next.js", "Zustand", "Tailwind CSS", "WCAG AA Accessibility"],
      },
      {
        id: "demo-fse-sk-3",
        category: "Backend & Data",
        items: ["Node.js", "FastAPI", "Express", "REST APIs", "PostgreSQL", "Prisma"],
      },
      {
        id: "demo-fse-sk-4",
        category: "Testing & DevOps",
        items: ["Playwright", "Jest", "GitHub Actions", "Docker", "AWS", "Linux"],
      },
    ],
    sectionOrder: ["summary", "experience", "projects", "skills", "education"],
  },

  "frontend-engineer": {
    personalInfo: {
      fullName: "Liam O'Connor",
      role: "Frontend Engineer",
      email: "liam.oconnor@example.com",
      phone: "+1 (555) 019-4412",
      location: "Seattle, WA (Sample Profile)",
      linkedin: "linkedin.com/in/liam-oconnor-demo",
      github: "github.com/liam-oconnor-demo",
      portfolio: "liam-ui.example.com",
    },
    summary:
      "Frontend Engineer specializing in accessible design systems, Next.js performance tuning, and interactive React interfaces. Experienced in WCAG AA compliance, Core Web Vitals optimization, and automated visual regression testing.",
    experience: [
      {
        id: "demo-fe-exp-1",
        company: "Cedarline Design Systems",
        role: "Frontend Software Engineer",
        location: "Seattle, WA",
        startDate: "2023",
        endDate: "Present",
        bullets: [
          "Authored 24 accessible React + TypeScript primitives with keyboard navigation and focus management adopted across 4 web apps.",
          "Reduced Largest Contentful Paint from 3.1s to 1.4s via code splitting, image optimization, and server component migration.",
          "Maintained 120+ Playwright and React Testing Library checks covering responsive mobile and desktop journeys.",
        ],
      },
      {
        id: "demo-fe-exp-2",
        company: "Kestrel Media Lab",
        role: "Junior Frontend Developer",
        location: "Portland, OR",
        startDate: "2021",
        endDate: "2023",
        bullets: [
          "Delivered responsive video dashboard filters and keyboard shortcuts, lifting weekly session duration by 17%.",
          "Partnered with backend engineers across 12 REST API endpoints to standardize loading, empty, and error states.",
        ],
      },
    ],
    projects: [
      {
        id: "demo-fe-proj-1",
        name: "PaletteGrid — Accessible Token Inspector",
        techStack: "Next.js, TypeScript, Tailwind CSS, Radix UI",
        link: "palettegrid.example.com",
        bullets: [
          "Built an interactive WCAG contrast checker and CSS custom-property exporter used by 800+ beta testers.",
        ],
      },
    ],
    education: [
      {
        id: "demo-fe-edu-1",
        institution: "Pacific Northwest Institute (Sample)",
        degree: "B.S. in Human-Computer Interaction",
        field: "Frontend Engineering & Design Systems",
        startDate: "2017",
        endDate: "2021",
      },
    ],
    skills: [
      {
        id: "demo-fe-sk-1",
        category: "Frontend",
        items: ["React", "Next.js", "TypeScript", "HTML5", "Tailwind CSS", "CSS Grid"],
      },
      {
        id: "demo-fe-sk-2",
        category: "Quality & UX",
        items: ["WCAG AA", "Playwright", "Jest", "Core Web Vitals", "Storybook"],
      },
    ],
    sectionOrder: ["summary", "experience", "projects", "skills", "education"],
  },

  "backend-developer": {
    personalInfo: {
      fullName: "Nadia Hassan",
      role: "Backend Software Engineer",
      email: "nadia.hassan@example.com",
      phone: "+1 (555) 016-7731",
      location: "Toronto, ON (Sample Profile)",
      linkedin: "linkedin.com/in/nadia-hassan-demo",
      github: "github.com/nadia-hassan-demo",
      portfolio: "nadia-systems.example.com",
    },
    summary:
      "Backend Engineer focused on high-throughput Node.js, Python (FastAPI), and PostgreSQL APIs. Experienced in query optimization, background job queues, distributed rate limiting, and zero-downtime containerized releases.",
    experience: [
      {
        id: "demo-be-exp-1",
        company: "Veridian FinTech",
        role: "Backend Engineer",
        location: "Toronto, ON",
        startDate: "2022",
        endDate: "Present",
        bullets: [
          "Re-indexed ledger reporting queries in PostgreSQL, reducing p95 API latency from 640ms to 145ms.",
          "Implemented Redis sliding-window rate limiting and idempotency keys across 18 public webhook endpoints.",
          "Automated Docker build and migration checks in GitHub Actions, cutting production release duration by 52%.",
        ],
      },
      {
        id: "demo-be-exp-2",
        company: "Brightleaf Logistics",
        role: "Associate Backend Developer",
        location: "Remote",
        startDate: "2020",
        endDate: "2022",
        bullets: [
          "Built FastAPI shipment tracking microservices processing 90,000+ daily webhook updates with structured audit logs.",
          "Wrote contract tests for 9 external carrier APIs, catching schema drift before staging deploys.",
        ],
      },
    ],
    projects: [
      {
        id: "demo-be-proj-1",
        name: "QueueWatch — Job Telemetry Service",
        techStack: "Node.js, TypeScript, PostgreSQL, Redis, Docker",
        link: "queuewatch.example.com",
        bullets: [
          "Created dead-letter replay controls and latency histograms handling 15,000 simulated worker events per minute.",
        ],
      },
    ],
    education: [
      {
        id: "demo-be-edu-1",
        institution: "Northern Tech University (Sample)",
        degree: "B.Eng. in Software Engineering",
        field: "Databases & Systems Architecture",
        startDate: "2016",
        endDate: "2020",
      },
    ],
    skills: [
      {
        id: "demo-be-sk-1",
        category: "Backend & APIs",
        items: ["Node.js", "TypeScript", "Python", "FastAPI", "REST APIs", "Webhooks"],
      },
      {
        id: "demo-be-sk-2",
        category: "Databases & Infra",
        items: ["PostgreSQL", "Prisma", "Redis", "Docker", "AWS", "Linux"],
      },
    ],
    sectionOrder: ["summary", "experience", "projects", "skills", "education"],
  },

  "product-manager": {
    personalInfo: {
      fullName: "Daniel Kim",
      role: "Product Manager",
      email: "daniel.kim@example.com",
      phone: "+1 (555) 012-8840",
      location: "New York, NY (Sample Profile)",
      linkedin: "linkedin.com/in/daniel-kim-demo",
      github: "github.com/daniel-kim-demo",
      portfolio: "daniel-pm.example.com",
    },
    summary:
      "Product Manager with 4+ years leading B2B SaaS onboarding, workflow automation, and funnel experimentation. Partners closely with engineering and design to ship measurable activation and retention gains.",
    experience: [
      {
        id: "demo-pm-exp-1",
        company: "SignalBridge Workspace",
        role: "Product Manager — Growth & Activation",
        location: "New York, NY",
        startDate: "2023",
        endDate: "Present",
        bullets: [
          "Redesigned self-serve trial onboarding across 3 user segments, raising week-1 activation from 31% to 44%.",
          "Prioritized quarterly roadmap with a 7-person engineering squad, shipping 14 customer-requested workflow releases on schedule.",
          "Defined telemetry funnels and A/B test guardrails cutting experiment analysis cycles from 2 weeks to 3 days.",
        ],
      },
      {
        id: "demo-pm-exp-2",
        company: "Clearpath Billing",
        role: "Associate Product Manager",
        location: "Boston, MA",
        startDate: "2021",
        endDate: "2023",
        bullets: [
          "Launched automated invoice reminders adopted by 1,100 SMB accounts, lowering late-payment tickets by 22%.",
          "Conducted 45+ customer discovery interviews to shape Q3 enterprise reporting requirements.",
        ],
      },
    ],
    projects: [
      {
        id: "demo-pm-proj-1",
        name: "Activation Playbook & Experiment Tracker",
        techStack: "SQL, Amplitude, Figma, Notion",
        link: "playbook.example.com",
        bullets: [
          "Standardized hypothesis briefs and post-launch scorecards adopted across 4 product squads.",
        ],
      },
    ],
    education: [
      {
        id: "demo-pm-edu-1",
        institution: "Metro Business & Tech College (Sample)",
        degree: "B.A. in Economics & Information Systems",
        field: "Product Strategy & Quantitative Analysis",
        startDate: "2017",
        endDate: "2021",
      },
    ],
    skills: [
      {
        id: "demo-pm-sk-1",
        category: "Product Strategy",
        items: ["Roadmapping", "A/B Testing", "User Research", "PRD Writing", "Agile"],
      },
      {
        id: "demo-pm-sk-2",
        category: "Analytics & Tools",
        items: ["SQL", "Mixpanel", "Figma", "Jira", "Funnel Diagnostics"],
      },
    ],
    sectionOrder: ["summary", "experience", "skills", "projects", "education"],
  },

  "data-analyst": {
    personalInfo: {
      fullName: "Sofia Alvarez",
      role: "Data Analyst",
      email: "sofia.alvarez@example.com",
      phone: "+1 (555) 017-3305",
      location: "Chicago, IL (Sample Profile)",
      linkedin: "linkedin.com/in/sofia-alvarez-demo",
      github: "github.com/sofia-alvarez-demo",
      portfolio: "sofia-data.example.com",
    },
    summary:
      "Data Analyst skilled in SQL, Python, dbt, and executive BI dashboards. Translates product, operations, and cohort data into clear forecasting models and decision-ready KPI reporting.",
    experience: [
      {
        id: "demo-da-exp-1",
        company: "Brightleaf Retail Analytics",
        role: "Senior Data Analyst",
        location: "Chicago, IL",
        startDate: "2023",
        endDate: "Present",
        bullets: [
          "Built modular dbt + PostgreSQL revenue models replacing 11 manual spreadsheet reports, saving 14 analyst hours weekly.",
          "Analyzed cohort churn signals across 180k customer accounts, informing retention offers that lifted 90-day renewals by 8%.",
        ],
      },
      {
        id: "demo-da-exp-2",
        company: "Midwest Supply Co.",
        role: "Data Analyst",
        location: "Chicago, IL",
        startDate: "2021",
        endDate: "2023",
        bullets: [
          "Developed regional inventory reorder dashboards in Tableau reducing warehouse stockouts by 16%.",
          "Automated weekly Python data-quality checks flagging missing pipeline partitions before morning syncs.",
        ],
      },
    ],
    projects: [
      {
        id: "demo-da-proj-1",
        name: "Cohort Retention & SLA Forecast Notebook",
        techStack: "Python, SQL, dbt, Pandas, Tableau",
        link: "cohort-lab.example.com",
        bullets: [
          "Modeled 14-day fulfillment demand across 1,500 sample SKUs with automated anomaly alerts.",
        ],
      },
    ],
    education: [
      {
        id: "demo-da-edu-1",
        institution: "Great Lakes University (Sample)",
        degree: "B.S. in Statistics & Data Science",
        field: "Applied Analytics & Databases",
        startDate: "2017",
        endDate: "2021",
        gpa: "3.9 / 4.0",
      },
    ],
    skills: [
      {
        id: "demo-da-sk-1",
        category: "Data & Warehouses",
        items: ["SQL", "PostgreSQL", "dbt", "BigQuery", "Data Modeling"],
      },
      {
        id: "demo-da-sk-2",
        category: "Programming & BI",
        items: ["Python", "Pandas", "Tableau", "Looker", "A/B Testing"],
      },
    ],
    sectionOrder: ["summary", "experience", "projects", "skills", "education"],
  },
};

import { z } from "zod";

export const themeConfigSchema = z.object({
  accentColor: z.string().default("#4F46E5"),
  fontFamily: z.enum(["sans", "serif", "mono"]).default("sans"),
  density: z.enum(["compact", "comfortable"]).default("comfortable"),
});

export type ThemeConfig = z.infer<typeof themeConfigSchema>;

export const resumeProfileSchema = z.object({
  fullName: z.string().default(""),
  headline: z.string().default(""),
  email: z.string().default(""),
  phone: z.string().default(""),
  location: z.string().default(""),
  website: z.string().default(""),
  linkedin: z.string().default(""),
  github: z.string().default(""),
});

export const experienceItemSchema = z.object({
  id: z.string(),
  company: z.string(),
  role: z.string(),
  location: z.string().optional().default(""),
  startDate: z.string(),
  endDate: z.string().optional().default("Present"),
  bullets: z.array(z.string()).default([]),
});

export const educationItemSchema = z.object({
  id: z.string(),
  institution: z.string(),
  degree: z.string(),
  field: z.string().optional().default(""),
  startDate: z.string().optional().default(""),
  endDate: z.string().optional().default(""),
  gpa: z.string().optional().default(""),
});

export const projectItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional().default(""),
  url: z.string().optional().default(""),
  highlights: z.array(z.string()).default([]),
});

export const resumeContentSchema = z.object({
  profile: resumeProfileSchema,
  summary: z.string().default(""),
  experience: z.array(experienceItemSchema).default([]),
  education: z.array(educationItemSchema).default([]),
  projects: z.array(projectItemSchema).default([]),
  skills: z.array(z.string()).default([]),
});

export type ResumeContent = z.infer<typeof resumeContentSchema>;

export const atsFeedbackSchema = z.object({
  overallScore: z.number().min(0).max(100),
  keywordMatch: z.number().min(0).max(100),
  atsFormatting: z.number().min(0).max(100),
  quantifiedImpact: z.number().min(0).max(100),
  missingKeywords: z.array(z.string()).default([]),
  actionableFixes: z.array(z.string()).default([]),
});

export type AtsFeedback = z.infer<typeof atsFeedbackSchema>;

// =============================================================================
// Phase 2 Shared ResumeData Model & Persona Seeds
// =============================================================================

export type ResumeSectionKey =
  | "summary"
  | "experience"
  | "projects"
  | "education"
  | "skills";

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
    avatarUrl: z.string().max(200_000).optional(),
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
      fullName: "Maya Patel",
      role: "Full-Stack Software Engineer",
      email: "maya.patel@example.com",
      phone: "+1 (555) 014-2890",
      location: "Austin, TX (Sample Profile)",
      linkedin: "linkedin.com/in/maya-patel-demo",
      github: "github.com/maya-patel-demo",
      portfolio: "maya-patel.example.com",
    },
    summary:
      "Full-Stack Software Engineer with 4+ years building TypeScript, React, Next.js, and PostgreSQL web applications. Focused on server-rendered performance, reliable REST APIs, and automated end-to-end testing.",
    experience: [
      {
        id: "demo-fse-exp-1",
        company: "Northstar Cloud Systems",
        role: "Senior Full-Stack Engineer",
        location: "Austin, TX",
        startDate: "2023",
        endDate: "Present",
        bullets: [
          "Migrated core workspace views to Next.js server rendering, cutting median page load time by 38% across 40k monthly active users.",
          "Designed a shared React + TypeScript component kit used by 3 product squads, reducing duplicate UI code by 28%.",
          "Built PostgreSQL indexing and caching pipelines sustaining 65,000+ requests/hour during peak billing exports.",
        ],
      },
      {
        id: "demo-fse-exp-2",
        company: "Harborlight Commerce",
        role: "Software Engineer",
        location: "Remote",
        startDate: "2021",
        endDate: "2023",
        bullets: [
          "Implemented self-serve merchant onboarding workflows in React and Node.js, lifting completion rate by 19%.",
          "Added 140+ Jest and Playwright integration checks to CI, reducing post-release UI regressions by 35%.",
        ],
      },
    ],
    projects: [
      {
        id: "demo-fse-proj-1",
        name: "DocPulse — Collaborative Spec Reviewer",
        techStack: "Next.js, TypeScript, PostgreSQL, Prisma, Tailwind CSS",
        link: "docpulse.example.com",
        bullets: [
          "Built live comment threads and version diffs with server-validated permissions handling 1,200+ sample documents.",
        ],
      },
      {
        id: "demo-fse-proj-2",
        name: "LedgerFlow — Team Expense Tracker",
        techStack: "React, Node.js, PostgreSQL, Docker",
        link: "ledgerflow.example.com",
        bullets: [
          "Created automated receipt categorization and scheduled budget digests with sub-180ms query response times.",
        ],
      },
    ],
    education: [
      {
        id: "demo-fse-edu-1",
        institution: "State University of Texas (Sample)",
        degree: "B.S. in Computer Science",
        field: "Distributed Systems & Web Engineering",
        startDate: "2017",
        endDate: "2021",
        gpa: "3.8 / 4.0",
      },
    ],
    skills: [
      {
        id: "demo-fse-sk-1",
        category: "Languages",
        items: ["TypeScript", "JavaScript (ES6+)", "Python", "SQL"],
      },
      {
        id: "demo-fse-sk-2",
        category: "Frontend",
        items: ["React", "Next.js", "Zustand", "Tailwind CSS", "Accessibility"],
      },
      {
        id: "demo-fse-sk-3",
        category: "Backend & Data",
        items: ["Node.js", "Express", "REST APIs", "PostgreSQL", "Prisma"],
      },
      {
        id: "demo-fse-sk-4",
        category: "Testing & Cloud",
        items: ["Playwright", "Jest", "GitHub Actions", "Docker", "AWS"],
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

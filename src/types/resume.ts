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
    fullName: z.string(),
    role: z.string(),
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    linkedin: z.string(),
    github: z.string(),
    portfolio: z.string(),
    avatarUrl: z.string().optional(),
  }),
  summary: z.string(),
  experience: z.array(
    z.object({
      id: z.string(),
      company: z.string(),
      role: z.string(),
      location: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      bullets: z.array(z.string()),
    })
  ),
  projects: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      techStack: z.string(),
      link: z.string(),
      bullets: z.array(z.string()),
    })
  ),
  education: z.array(
    z.object({
      id: z.string(),
      institution: z.string(),
      degree: z.string(),
      field: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      gpa: z.string().optional(),
    })
  ),
  skills: z.array(
    z.object({
      id: z.string(),
      category: z.string(),
      items: z.array(z.string()),
    })
  ),
  sectionOrder: z.array(
    z.enum(["summary", "experience", "projects", "education", "skills"])
  ),
});

export type PersonaKey =
  | "fullstack-engineer"
  | "frontend-engineer"
  | "backend-developer"
  | "product-manager"
  | "data-analyst";

const AJAY_PERSONAL_BASE = {
  fullName: "Ajay Singh Rawat",
  email: "ajay.work72@gmail.com",
  phone: "+91 9270071282",
  location: "India · Open to Relocation",
  linkedin: "linkedin.com/in/engineer-ajay",
  github: "github.com/AjaySRawat07",
  portfolio: "ajay-portfolio-seven.vercel.app",
};

const AJAY_EDUCATION: ResumeEducation[] = [
  {
    id: "ajay-edu-1",
    institution: "Graphic Era University, Dehradun, India",
    degree: "Master of Computer Applications (MCA)",
    field: "Computer Applications & Software Engineering",
    startDate: "2021",
    endDate: "2023",
  },
  {
    id: "ajay-edu-2",
    institution: "Shri Guru Ram Rai University, Dehradun, India",
    degree: "Bachelor of Computer Applications (BCA)",
    field: "Computer Science",
    startDate: "2018",
    endDate: "2021",
  },
];

export const PERSONA_SEEDS: Record<PersonaKey, ResumeData> = {
  "fullstack-engineer": {
    personalInfo: {
      ...AJAY_PERSONAL_BASE,
      role: "Full Stack Software Engineer | React, Next.js, Node.js, TypeScript",
    },
    summary:
      "Full-stack Software Engineer with 3+ years designing, building, and shipping production-grade web applications end-to-end, from concept through deployment. Delivered 6+ applications, shrinking release cycles by 60% and lifting rendering performance by 45% within Agile/Scrum teams across ReactJS, Next.js, TypeScript, Node.js, Express.js, MongoDB, and PostgreSQL.",
    experience: [
      {
        id: "ajay-fse-exp-1",
        company: "Vaultize Technologies",
        role: "Software Engineer",
        location: "Product-Based Company",
        startDate: "April 2024",
        endDate: "Present",
        bullets: [
          "Engineered 15+ reusable ReactJS components for an enterprise file-sharing platform, cutting feature delivery time by 30% across 5+ client deployments.",
          "Designed and executed 200+ test cases using Jest and Playwright for unit and integration testing, reducing production bugs by 40%.",
          "Led migration from client-side to server-side rendering with Next.js, improving page load speed by 45%, lifting SEO ranking by 3 positions, and boosting user retention by 15%.",
          "Optimized real-time document review features to sustain 100,000+ requests/hour and 100+ concurrent users with zero downtime.",
          "Automated CI/CD pipelines with GitHub Actions, cutting deployment time by 60%, and reviewed 50+ PRs/month across a 6-person team.",
        ],
      },
      {
        id: "ajay-fse-exp-2",
        company: "Geekster",
        role: "Full Stack Development Apprentice",
        location: "Intensive Training Programme",
        startDate: "June 2023",
        endDate: "February 2024",
        bullets: [
          "Developed and deployed 8+ full-stack MERN applications covering REST API design, relational database modeling, and responsive UI development.",
          "Secured first place in a competitive hackathon by architecting and shipping a polished OTT streaming platform under strict time constraints.",
          "Solved 250+ Data Structures & Algorithms problems in Java and C++ and competed in weekly LeetCode and Codeforces contests.",
        ],
      },
    ],
    projects: [
      {
        id: "ajay-fse-proj-1",
        name: "TalentGraph — AI Resume Builder",
        techStack: "Next.js, TypeScript, OpenAI API, Supabase, Zustand, Tailwind CSS",
        link: "talentgraph.netlify.app",
        bullets: [
          "Built and launched an AI-powered resume builder with JD-tailored suggestions and custom PDF export in under 6 weeks with a 20-component library.",
          "Integrated generative AI for content drafting and Supabase for auth, cutting average resume creation time by 70%.",
        ],
      },
      {
        id: "ajay-fse-proj-2",
        name: "Finance Management System",
        techStack: "Next.js, TypeScript, Prisma, Inngest, Supabase",
        link: "finance-buddy-murex.vercel.app",
        bullets: [
          "Architected a full-stack expense tracker with AI summaries, automated receipt scanning, real-time charts, and scheduled alerts handling 500+ transactions in sub-200ms.",
          "Optimized Prisma/PostgreSQL queries for 3x faster data retrieval with automated GitHub Actions CI/CD.",
        ],
      },
    ],
    education: AJAY_EDUCATION,
    skills: [
      {
        id: "ajay-fse-sk-1",
        category: "Languages",
        items: ["JavaScript (ES6+)", "TypeScript", "Python", "C++", "C#", "Golang & Rust (learning)"],
      },
      {
        id: "ajay-fse-sk-2",
        category: "Frontend",
        items: ["ReactJS", "Next.js", "Redux", "Zustand", "HTML5", "CSS3", "Tailwind CSS"],
      },
      {
        id: "ajay-fse-sk-3",
        category: "Backend & Data",
        items: ["Node.js", "Express.js", "REST APIs", "PostgreSQL", "MongoDB", "Supabase", "Prisma"],
      },
      {
        id: "ajay-fse-sk-4",
        category: "Testing & DevOps",
        items: ["Jest", "Playwright", "GitHub Actions", "Docker", "CI/CD", "Vercel", "Linux"],
      },
    ],
    sectionOrder: ["summary", "experience", "projects", "skills", "education"],
  },

  "frontend-engineer": {
    personalInfo: {
      ...AJAY_PERSONAL_BASE,
      role: "Frontend Software Engineer | React.js | Next.js | TypeScript",
    },
    summary:
      "Frontend Developer with 3+ years building responsive, high-performance interfaces with ReactJS and Next.js. Shipped 6+ production apps, cutting release cycles by 60% and improving rendering performance by 45% across ReactJS, Next.js, TypeScript, Redux, Zustand, and automated Jest/Playwright UI testing.",
    experience: [
      {
        id: "ajay-fe-exp-1",
        company: "Vaultize Technologies",
        role: "Software Engineer — Frontend",
        location: "Product-Based Company",
        startDate: "April 2024",
        endDate: "Present",
        bullets: [
          "Built 15+ reusable ReactJS components in TypeScript for an enterprise file-sharing platform, cutting feature delivery time by 30% across 5+ client deployments.",
          "Migrated core views from client-side rendering to Next.js SSR, improving page load speed by 45%, boosting SEO ranking by 3 positions, and lifting user retention by 15%.",
          "Wrote 200+ Jest and Playwright UI/integration tests, cutting production bugs by 40% while collaborating on 10+ REST API contracts.",
          "Rolled out UI accessibility and security enhancements driving a 20% increase in user engagement within 60 days.",
        ],
      },
      {
        id: "ajay-fe-exp-2",
        company: "Geekster",
        role: "Full Stack Development Apprentice",
        location: "Intensive Training Programme",
        startDate: "June 2023",
        endDate: "February 2024",
        bullets: [
          "Built and deployed 6+ responsive MERN web applications focusing on accessible component architecture and REST API integration.",
          "Won first place in a hackathon by shipping a polished OTT streaming interface ahead of competing teams.",
        ],
      },
    ],
    projects: [
      {
        id: "ajay-fe-proj-1",
        name: "TalentGraph — UI Component Studio",
        techStack: "Next.js, TypeScript, Zustand, Tailwind CSS, OpenAI API",
        link: "talentgraph.netlify.app",
        bullets: [
          "Launched an interactive resume builder with a 20-component Tailwind/React library and instant PDF preview, cutting resume creation time by 70%.",
        ],
      },
      {
        id: "ajay-fe-proj-2",
        name: "Finance Management Dashboard",
        techStack: "Next.js, TypeScript, Prisma, Supabase, Recharts",
        link: "finance-buddy-murex.vercel.app",
        bullets: [
          "Delivered real-time expense analytics charts, receipt scanning workflows, and instant filtering handling 500+ transactions under 200ms.",
        ],
      },
    ],
    education: AJAY_EDUCATION,
    skills: [
      {
        id: "ajay-fe-sk-1",
        category: "Frontend Architecture",
        items: ["ReactJS", "Next.js", "TypeScript", "JavaScript (ES6+)", "Redux", "Zustand", "Tailwind CSS"],
      },
      {
        id: "ajay-fe-sk-2",
        category: "Quality & Testing",
        items: ["Jest", "Playwright", "Responsive Web Design", "SSR / Core Web Vitals", "Code Review"],
      },
      {
        id: "ajay-fe-sk-3",
        category: "Backend & Cloud",
        items: ["Node.js", "Express.js", "PostgreSQL", "Supabase", "Prisma", "GitHub Actions", "Vercel"],
      },
    ],
    sectionOrder: ["summary", "experience", "projects", "skills", "education"],
  },

  "backend-developer": {
    personalInfo: {
      ...AJAY_PERSONAL_BASE,
      role: "Backend Developer | Node.js | TypeScript | Express | PostgreSQL | MongoDB",
    },
    summary:
      "Backend Software Engineer with 3+ years designing, scaling, and securing server-side systems using Node.js, Express.js, RESTful APIs, MongoDB, and PostgreSQL. Owns services end-to-end sustaining 100,000+ requests/hour with zero downtime, 200+ automated tests, and CI/CD pipelines cutting deployment time by 60%.",
    experience: [
      {
        id: "ajay-be-exp-1",
        company: "Vaultize Technologies",
        role: "Software Engineer — Backend & APIs",
        location: "Product-Based Company",
        startDate: "April 2024",
        endDate: "Present",
        bullets: [
          "Optimized real-time document review APIs to sustain 100,000+ requests/hour and 100+ concurrent users with zero production downtime across PostgreSQL and MongoDB.",
          "Strengthened backend security with fine-grained access controls and audit trails across the codebase, driving 20% higher engagement.",
          "Designed 10+ REST API integrations and reviewed 50+ PRs/month, setting engineering standards across a 6-person team.",
          "Automated GitHub Actions CI/CD and Docker environments, cutting release deployment time by 60%.",
        ],
      },
      {
        id: "ajay-be-exp-2",
        company: "Geekster",
        role: "Full Stack Development Apprentice",
        location: "Intensive Training Programme",
        startDate: "June 2023",
        endDate: "February 2024",
        bullets: [
          "Built 6+ production backend services with Express.js, REST API architecture, MongoDB aggregations, and relational schemas.",
          "Solved 150+ Data Structures & Algorithms problems in Java/C++ and competed weekly on LeetCode and Codeforces.",
        ],
      },
    ],
    projects: [
      {
        id: "ajay-be-proj-1",
        name: "Finance Management API & Worker",
        techStack: "Next.js, TypeScript, Prisma, PostgreSQL, Inngest, Supabase",
        link: "finance-buddy-murex.vercel.app",
        bullets: [
          "Engineered backend workflows handling 500+ transactions in sub-200ms with automated receipt OCR, scheduled alerts, and 3x faster Prisma queries.",
        ],
      },
      {
        id: "ajay-be-proj-2",
        name: "TalentGraph Backend Engine",
        techStack: "Node.js, TypeScript, OpenAI API, Supabase Auth",
        link: "talentgraph.netlify.app",
        bullets: [
          "Architected AI generation APIs and Supabase auth pipelines, reducing end-to-end resume creation latency by 70%.",
        ],
      },
    ],
    education: AJAY_EDUCATION,
    skills: [
      {
        id: "ajay-be-sk-1",
        category: "Backend & Databases",
        items: ["Node.js", "Express.js", "RESTful APIs", "PostgreSQL", "MongoDB", "SQL", "Prisma ORM", "Supabase"],
      },
      {
        id: "ajay-be-sk-2",
        category: "Languages & Architecture",
        items: ["TypeScript", "JavaScript (ES6+)", "Python", "C++", "C#", "System Design", "Access Control"],
      },
      {
        id: "ajay-be-sk-3",
        category: "Testing & DevOps",
        items: ["Jest", "Playwright", "GitHub Actions", "Docker", "CI/CD", "Linux", "Bash"],
      },
    ],
    sectionOrder: ["summary", "experience", "projects", "skills", "education"],
  },

  "product-manager": {
    personalInfo: {
      ...AJAY_PERSONAL_BASE,
      role: "Product Engineer | Full-Stack Architecture & UX Growth",
    },
    summary:
      "Product-minded Software Engineer with 3+ years bridging UX architecture, Agile sprint leadership, and scalable React/Node systems. Lifted user engagement by 20% and retention by 15% across 5+ enterprise deployments while reviewing 50+ PRs/month.",
    experience: [
      {
        id: "ajay-pm-exp-1",
        company: "Vaultize Technologies",
        role: "Software Engineer — Product Delivery",
        location: "Product-Based Company",
        startDate: "April 2024",
        endDate: "Present",
        bullets: [
          "Owned end-to-end delivery of enterprise UX upgrades driving 20% user engagement growth within 60 days and 15% higher retention.",
          "Led Next.js SSR optimization lifting SEO ranking by 3 positions and accelerating load speed by 45% across 5+ enterprise client deployments.",
          "Standardized a 15+ component UI library reducing feature delivery cycles by 30% across Agile/Scrum sprints.",
        ],
      },
      {
        id: "ajay-pm-exp-2",
        company: "Geekster",
        role: "Full Stack Development Apprentice",
        location: "Intensive Training Programme",
        startDate: "June 2023",
        endDate: "February 2024",
        bullets: [
          "Secured 1st place in a product hackathon by shipping a full OTT streaming MVP with seamless onboarding under tight deadlines.",
          "Collaborated across full-stack MERN projects from schema modeling through user-tested UI delivery.",
        ],
      },
    ],
    projects: [
      {
        id: "ajay-pm-proj-1",
        name: "TalentGraph — AI Career SaaS",
        techStack: "Next.js, TypeScript, OpenAI API, Supabase, Figma",
        link: "talentgraph.netlify.app",
        bullets: [
          "Designed and launched an end-to-end AI resume platform cutting user drafting time by 70% in under 6 weeks.",
        ],
      },
    ],
    education: AJAY_EDUCATION,
    skills: [
      {
        id: "ajay-pm-sk-1",
        category: "Product & Agile",
        items: ["Agile/Scrum", "Sprint Planning", "Technical Documentation", "Figma", "Code Review", "SEO Performance"],
      },
      {
        id: "ajay-pm-sk-2",
        category: "Full-Stack Tech",
        items: ["ReactJS", "Next.js", "TypeScript", "Node.js", "PostgreSQL", "Supabase", "Playwright"],
      },
    ],
    sectionOrder: ["summary", "experience", "skills", "projects", "education"],
  },

  "data-analyst": {
    personalInfo: {
      ...AJAY_PERSONAL_BASE,
      role: "Systems & Database Software Engineer | SQL · MongoDB · Scale",
    },
    summary:
      "Software & Database Engineer experienced in high-throughput query optimization, telemetry pipelines, and PostgreSQL/MongoDB modeling. Tuned transactional queries 3x faster under sub-200ms latency and scaled document systems to 100,000+ requests/hour.",
    experience: [
      {
        id: "ajay-da-exp-1",
        company: "Vaultize Technologies",
        role: "Software Engineer — Performance & Data Systems",
        location: "Product-Based Company",
        startDate: "April 2024",
        endDate: "Present",
        bullets: [
          "Engineered real-time document telemetry and audit trails sustaining 100,000+ requests/hour and 100+ concurrent users across PostgreSQL and MongoDB.",
          "Executed 200+ automated Jest/Playwright validation suites cutting production incidents by 40%.",
          "Maintained containerized Docker pipelines and automated CI/CD release verification cutting deploy time by 60%.",
        ],
      },
      {
        id: "ajay-da-exp-2",
        company: "Geekster",
        role: "Full Stack Development Apprentice",
        location: "Intensive Training Programme",
        startDate: "June 2023",
        endDate: "February 2024",
        bullets: [
          "Solved 250+ algorithmic optimization problems in C++ and Java and competed weekly in LeetCode and Codeforces.",
          "Designed normalized relational PostgreSQL schemas and MongoDB aggregation pipelines across 8+ apps.",
        ],
      },
    ],
    projects: [
      {
        id: "ajay-da-proj-1",
        name: "Finance Analytics & Receipt Engine",
        techStack: "PostgreSQL, Prisma ORM, Next.js, TypeScript, Inngest",
        link: "finance-buddy-murex.vercel.app",
        bullets: [
          "Built AI expense aggregation handling 500+ transactions in sub-200ms with 3x faster Prisma query indexing.",
        ],
      },
    ],
    education: AJAY_EDUCATION,
    skills: [
      {
        id: "ajay-da-sk-1",
        category: "Databases & Querying",
        items: ["PostgreSQL", "MongoDB", "SQL", "NoSQL", "Prisma ORM", "Supabase", "Query Optimization"],
      },
      {
        id: "ajay-da-sk-2",
        category: "Languages & Tooling",
        items: ["TypeScript", "JavaScript", "Python", "C++", "Docker", "GitHub Actions", "Linux/Bash"],
      },
    ],
    sectionOrder: ["summary", "experience", "projects", "skills", "education"],
  },
};

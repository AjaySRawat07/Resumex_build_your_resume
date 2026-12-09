import type { ExperienceLevel, OnboardingGoal } from "@/types/resume";

export type GoalIconKey = "briefcase" | "graduation" | "shuffle" | "globe";
export type StartModeIconKey = "wand" | "upload";

export interface OnboardingStepMeta {
  step: number;
  label: string;
}

export interface OnboardingGoalOption {
  id: OnboardingGoal;
  title: string;
  description: string;
  icon: GoalIconKey;
}

export interface OnboardingStartMode {
  id: "scratch" | "upload";
  title: string;
  description: string;
  icon: StartModeIconKey;
}

export interface ExperienceLevelOption {
  id: ExperienceLevel;
  title: string;
  subtitle: string;
}

export const ONBOARDING_STEPS: OnboardingStepMeta[] = [
  { step: 1, label: "Your Goal" },
  { step: 2, label: "Experience" },
  { step: 3, label: "Target Role" },
  { step: 4, label: "Pick Template" },
];

export const GOAL_OPTIONS: OnboardingGoalOption[] = [
  {
    id: "next-job",
    title: "Landing My Next Job",
    description: "Optimize your experience to match open roles.",
    icon: "briefcase",
  },
  {
    id: "first-job",
    title: "First Job / Student",
    description: "Build your first professional CV from scratch.",
    icon: "graduation",
  },
  {
    id: "career-switch",
    title: "Career Switch",
    description: "Pivot to a new industry and highlight transferable skills.",
    icon: "shuffle",
  },
  {
    id: "freelance-exec",
    title: "Freelance / Executive",
    description: "Showcase diverse gigs, consulting, or leadership roles.",
    icon: "globe",
  },
];

export const START_MODES: OnboardingStartMode[] = [
  {
    id: "scratch",
    title: "Start from Scratch with AI",
    description: "Answer a few questions to generate a tailored resume.",
    icon: "wand",
  },
  {
    id: "upload",
    title: "Upload & Upgrade Existing Resume",
    description: "We'll parse and enhance your current CV in seconds.",
    icon: "upload",
  },
];

export const EXPERIENCE_LEVELS: ExperienceLevelOption[] = [
  {
    id: "entry",
    title: "0–1 Years (Student / Fresher)",
    subtitle: "Internships, academic projects, coursework, and technical foundations",
  },
  {
    id: "mid",
    title: "2–4 Years (Mid-Level)",
    subtitle: "Production ownership, measurable metrics, and cross-functional delivery",
  },
  {
    id: "senior",
    title: "5–8 Years (Senior)",
    subtitle: "System architecture, mentorship, and high-leverage team impact",
  },
  {
    id: "lead",
    title: "8+ Years (Lead / Executive)",
    subtitle: "Org-wide technical strategy, leadership, and business outcomes",
  },
];

export const TARGET_ROLE_SUGGESTIONS: string[] = [
  "Software Engineer",
  "Product Manager",
  "Data Analyst",
  "Frontend Developer",
  "UI/UX Designer",
  "Full Stack Software Engineer",
  "Frontend Software Engineer",
  "Backend Developer",
  "Product Engineer",
  "Systems & Database Engineer",
];

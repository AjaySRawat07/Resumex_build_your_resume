import {
  BriefcaseBusiness,
  FilePlus2,
  Globe2,
  GraduationCap,
  Shuffle,
  Upload,
} from "lucide-react";
import type { ExperienceLevel, OnboardingGoal } from "@/types/resume";

export const ONBOARDING_STEPS = ["Goal", "Experience", "Role", "Template"];

export const GOAL_OPTIONS = [
  {
    id: "next-job",
    title: "Find my next job",
    subtitle: "Highlight recent work",
    icon: BriefcaseBusiness,
  },
  {
    id: "first-job",
    title: "Land my first job",
    subtitle: "Education and projects",
    icon: GraduationCap,
  },
  {
    id: "career-switch",
    title: "Change careers",
    subtitle: "Show transferable skills",
    icon: Shuffle,
  },
  {
    id: "freelance-exec",
    title: "Freelance or lead",
    subtitle: "Clients and leadership",
    icon: Globe2,
  },
] satisfies Choice<OnboardingGoal>[];

export const START_MODES = [
  { value: "scratch", label: "New resume", icon: FilePlus2 },
  { value: "upload", label: "Upload PDF", icon: Upload },
] as const;

export const EXPERIENCE_LEVELS = [
  { id: "entry", title: "Up to 1 year", subtitle: "Student or early career" },
  { id: "mid", title: "2–4 years", subtitle: "Mid-level" },
  { id: "senior", title: "5–7 years", subtitle: "Senior" },
  { id: "lead", title: "8+ years", subtitle: "Lead or executive" },
] satisfies Choice<ExperienceLevel>[];

export type Choice<T> = {
  id: T;
  title: string;
  subtitle: string;
  icon?: typeof BriefcaseBusiness;
};

export const TARGET_ROLE_SUGGESTIONS = [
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

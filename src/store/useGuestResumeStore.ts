"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_RESUME_DESIGN,
  PERSONA_SEEDS,
  type ExperienceLevel,
  type OnboardingGoal,
  type PersonaKey,
  type ResumeData,
  type ResumeDesignConfig,
  type ResumeSectionKey,
} from "@/types/resume";

export type OnboardingStartMode = "scratch" | "upload";

export interface GuestResumeState {
  goal: OnboardingGoal;
  startMode: OnboardingStartMode;
  experienceLevel: ExperienceLevel;
  targetRole: string;
  jobDescription: string;
  templateId: string;
  accentColor: string;
  designConfig: ResumeDesignConfig;
  resumeData: ResumeData;
  isHydrated: boolean;

  setGoal: (goal: OnboardingGoal) => void;
  setStartMode: (mode: OnboardingStartMode) => void;
  setExperienceLevel: (level: ExperienceLevel) => void;
  setTargetRole: (role: string) => void;
  setJobDescription: (jd: string) => void;
  setTemplateId: (templateId: string) => void;
  setAccentColor: (accentColor: string) => void;
  setDesignConfig: (designConfig: ResumeDesignConfig) => void;
  setResumeData: (data: ResumeData) => void;
  selectPersonaByRole: (role: string) => void;
  applyOnboardingDefaults: (
    goal: OnboardingGoal,
    experienceLevel: ExperienceLevel
  ) => void;
  setHasHydrated: (hydrated: boolean) => void;
  resetDraft: () => void;
}

export function getOnboardingRecommendation(
  goal: OnboardingGoal,
  experienceLevel: ExperienceLevel
): {
  templateId: string;
  sectionOrder: ResumeSectionKey[];
} {
  if (goal === "first-job" || experienceLevel === "entry") {
    return {
      templateId: "sage-peach-student",
      sectionOrder: [
        "education",
        "projects",
        "skills",
        "experience",
        "summary",
      ],
    };
  }

  if (goal === "career-switch") {
    return {
      templateId: "bw-infographic-bars",
      sectionOrder: [
        "summary",
        "skills",
        "experience",
        "projects",
        "education",
      ],
    };
  }

  if (goal === "freelance-exec" || experienceLevel === "lead") {
    return {
      templateId: "charcoal-dark-sidebar",
      sectionOrder: [
        "summary",
        "experience",
        "skills",
        "projects",
        "education",
      ],
    };
  }

  if (experienceLevel === "senior") {
    return {
      templateId: "cobalt-developer-pro",
      sectionOrder: [
        "summary",
        "experience",
        "skills",
        "projects",
        "education",
      ],
    };
  }

  return {
    templateId: "white-minimalist-timeline",
    sectionOrder: ["summary", "experience", "projects", "skills", "education"],
  };
}

export function inferPersonaKey(role: string): PersonaKey {
  const lower = role.toLowerCase();
  if (
    lower.includes("frontend") ||
    lower.includes("front-end") ||
    lower.includes("react") ||
    lower.includes("ui/ux")
  ) {
    return "frontend-engineer";
  }
  if (
    lower.includes("backend") ||
    lower.includes("back-end") ||
    lower.includes("node") ||
    lower.includes("api")
  ) {
    return "backend-developer";
  }
  if (lower.includes("product") || /\bpm\b/.test(lower)) {
    return "product-manager";
  }
  if (
    lower.includes("data") ||
    lower.includes("analyst") ||
    lower.includes("database") ||
    lower.includes("systems") ||
    /\bbi\b/.test(lower)
  ) {
    return "data-analyst";
  }
  return "fullstack-engineer";
}

export const useGuestResumeStore = create<GuestResumeState>()(
  persist(
    (set, get) => ({
      goal: "next-job",
      startMode: "scratch",
      experienceLevel: "mid",
      targetRole: "Full Stack Software Engineer",
      jobDescription: "",
      templateId: "white-minimalist-timeline",
      accentColor: "#334155",
      designConfig: DEFAULT_RESUME_DESIGN,
      resumeData: PERSONA_SEEDS["fullstack-engineer"],
      isHydrated: false,

      setGoal: (goal) => set({ goal }),
      setStartMode: (startMode) => set({ startMode }),
      setExperienceLevel: (experienceLevel) => set({ experienceLevel }),
      setTargetRole: (targetRole) =>
        set(({ resumeData }) => ({
          targetRole,
          resumeData: {
            ...resumeData,
            personalInfo: { ...resumeData.personalInfo, role: targetRole },
          },
        })),
      setJobDescription: (jobDescription) => set({ jobDescription }),
      setTemplateId: (templateId) => set({ templateId }),
      setAccentColor: (accentColor) => set({ accentColor }),
      setDesignConfig: (designConfig) => set({ designConfig }),
      setResumeData: (resumeData) => set({ resumeData }),

      selectPersonaByRole: (role) => {
        const personaKey = inferPersonaKey(role);
        const seed = PERSONA_SEEDS[personaKey];
        const currentOrder = get().resumeData.sectionOrder;
        set({
          targetRole: role,
          resumeData: {
            ...seed,
            personalInfo: {
              ...seed.personalInfo,
              role: role.trim() || seed.personalInfo.role,
            },
            sectionOrder: currentOrder,
          },
        });
      },

      applyOnboardingDefaults: (goal, experienceLevel) => {
        const { templateId, sectionOrder } = getOnboardingRecommendation(
          goal,
          experienceLevel
        );
        const currentData = get().resumeData;
        set({
          goal,
          experienceLevel,
          templateId,
          resumeData: {
            ...currentData,
            sectionOrder,
          },
        });
      },

      setHasHydrated: (isHydrated) => set({ isHydrated }),

      resetDraft: () =>
        set({
          goal: "next-job",
          startMode: "scratch",
          experienceLevel: "mid",
          targetRole: "Full Stack Software Engineer",
          jobDescription: "",
          templateId: "white-minimalist-timeline",
          accentColor: "#334155",
          designConfig: DEFAULT_RESUME_DESIGN,
          resumeData: PERSONA_SEEDS["fullstack-engineer"],
        }),
    }),
    {
      name: "resumix_guest_draft",
      partialize: (state) => ({
        goal: state.goal,
        startMode: state.startMode,
        experienceLevel: state.experienceLevel,
        targetRole: state.targetRole,
        jobDescription: state.jobDescription,
        templateId: state.templateId,
        accentColor: state.accentColor,
        designConfig: state.designConfig,
        resumeData: state.resumeData,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

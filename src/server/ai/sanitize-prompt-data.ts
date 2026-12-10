import "server-only";

import type { ResumeData } from "@/types/resume";

export interface PromptSafeResume {
  personalInfo: {
    fullName: string;
    role: string;
    location: string;
    linkedin: string;
    github: string;
    portfolio: string;
  };
  summary: string;
  experience: Array<{
    company: string;
    role: string;
    location: string;
    startDate: string;
    endDate: string;
    bullets: string[];
  }>;
  projects: Array<{
    name: string;
    techStack: string;
    link: string;
    bullets: string[];
  }>;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate: string;
    gpa?: string;
  }>;
  skills: Array<{
    category: string;
    items: string[];
  }>;
}

const DATA_URI_RE = /^data:[a-z0-9/+.-]+;base64,/i;

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || DATA_URI_RE.test(trimmed)) return "";
  return trimmed.slice(0, maxLen);
}

/**
 * Strips base64 avatar images, data URIs, internal entity IDs, and layout metadata
 * before serializing resume data into LLM prompts to protect token budgets and privacy.
 */
export function sanitizeResumeForPrompt(
  raw: ResumeData | Record<string, unknown> | unknown
): PromptSafeResume {
  const input = (raw && typeof raw === "object" ? raw : {}) as Partial<ResumeData>;
  const info = (input.personalInfo ?? {}) as Partial<ResumeData["personalInfo"]>;

  const experience = Array.isArray(input.experience)
    ? input.experience.slice(0, 15).map((exp) => ({
        company: cleanText(exp?.company, 160),
        role: cleanText(exp?.role, 160),
        location: cleanText(exp?.location, 120),
        startDate: cleanText(exp?.startDate, 40),
        endDate: cleanText(exp?.endDate, 40),
        bullets: Array.isArray(exp?.bullets)
          ? exp.bullets
              .slice(0, 12)
              .map((b) => cleanText(b, 600))
              .filter(Boolean)
          : [],
      }))
    : [];

  const projects = Array.isArray(input.projects)
    ? input.projects.slice(0, 12).map((proj) => ({
        name: cleanText(proj?.name, 160),
        techStack: cleanText(proj?.techStack, 200),
        link: cleanText(proj?.link, 200),
        bullets: Array.isArray(proj?.bullets)
          ? proj.bullets
              .slice(0, 8)
              .map((b) => cleanText(b, 600))
              .filter(Boolean)
          : [],
      }))
    : [];

  const education = Array.isArray(input.education)
    ? input.education.slice(0, 8).map((edu) => ({
        institution: cleanText(edu?.institution, 180),
        degree: cleanText(edu?.degree, 140),
        field: cleanText(edu?.field, 140),
        startDate: cleanText(edu?.startDate, 40),
        endDate: cleanText(edu?.endDate, 40),
        ...(edu?.gpa ? { gpa: cleanText(edu.gpa, 30) } : {}),
      }))
    : [];

  const skills = Array.isArray(input.skills)
    ? input.skills
        .slice(0, 12)
        .map((group) => ({
          category: cleanText(group?.category, 100),
          items: Array.isArray(group?.items)
            ? group.items
                .slice(0, 30)
                .map((item) => cleanText(item, 60))
                .filter(Boolean)
            : [],
        }))
        .filter((group) => group.items.length > 0)
    : [];

  return {
    personalInfo: {
      fullName: cleanText(info.fullName, 140),
      role: cleanText(info.role, 140),
      location: cleanText(info.location, 120),
      linkedin: cleanText(info.linkedin, 200),
      github: cleanText(info.github, 200),
      portfolio: cleanText(info.portfolio, 200),
    },
    summary: cleanText(input.summary, 1600),
    experience,
    projects,
    education,
    skills,
  };
}

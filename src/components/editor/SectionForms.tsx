"use client";

import type { ResumeData } from "@/types/resume";
import type { EditorTabMode } from "@/components/editor/types";
import { EducationForm } from "@/components/editor/sections/EducationForm";
import { ExperienceForm } from "@/components/editor/sections/ExperienceForm";
import { ProfileForm } from "@/components/editor/sections/ProfileForm";
import { ProjectsForm } from "@/components/editor/sections/ProjectsForm";
import { SkillsForm } from "@/components/editor/sections/SkillsForm";
import { SummaryForm } from "@/components/editor/sections/SummaryForm";

interface SectionFormsProps {
  mode: "cloud" | "guest";
  activeSection: Exclude<EditorTabMode, "jd-match">;
  data: ResumeData;
  targetRole: string;
  jobDescription: string;
  onChange: (next: ResumeData) => void;
  onJumpToJdMatch: () => void;
}

export function SectionForms({
  mode,
  activeSection,
  data,
  targetRole,
  jobDescription,
  onChange,
  onJumpToJdMatch,
}: SectionFormsProps) {
  switch (activeSection) {
    case "profile":
      return (
        <ProfileForm
          data={data}
          onChange={onChange}
          onJumpToJdMatch={onJumpToJdMatch}
        />
      );
    case "summary":
      return (
        <SummaryForm
          mode={mode}
          data={data}
          targetRole={targetRole}
          jobDescription={jobDescription}
          onChange={onChange}
        />
      );
    case "experience":
      return (
        <ExperienceForm
          mode={mode}
          data={data}
          targetRole={targetRole}
          jobDescription={jobDescription}
          onChange={onChange}
        />
      );
    case "projects":
      return (
        <ProjectsForm
          mode={mode}
          data={data}
          targetRole={targetRole}
          jobDescription={jobDescription}
          onChange={onChange}
        />
      );
    case "skills":
      return (
        <SkillsForm
          mode={mode}
          data={data}
          targetRole={targetRole}
          jobDescription={jobDescription}
          onChange={onChange}
        />
      );
    case "education":
      return <EducationForm data={data} onChange={onChange} />;
  }
}

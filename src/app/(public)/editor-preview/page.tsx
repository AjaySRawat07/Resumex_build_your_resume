"use client";

import { EDITOR_CUSTOMIZER_SAMPLE } from "@/config/sample-data";
import { PERSONA_SEEDS } from "@/types/resume";
import { ResumeEditorWorkspace } from "@/components/editor/ResumeEditorWorkspace";

export default function GuestEditorPreviewPage() {
  const seed = PERSONA_SEEDS["fullstack-engineer"];

  return (
    <ResumeEditorWorkspace
      mode="guest"
      initialTitle={`${seed.personalInfo.role} — Guest Draft`}
      initialTemplateId="modern-minimal"
      initialAccentColor="#4F46E5"
      initialTargetRole={seed.personalInfo.role}
      initialJobDescription={EDITOR_CUSTOMIZER_SAMPLE.jobDescription}
      initialAtsScore={EDITOR_CUSTOMIZER_SAMPLE.atsScore}
      initialData={seed}
    />
  );
}

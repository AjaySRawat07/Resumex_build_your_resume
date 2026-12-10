"use client";

import { PERSONA_SEEDS } from "@/types/resume";
import { ResumeEditorWorkspace } from "@/components/editor/ResumeEditorWorkspace";

export default function GuestEditorPreviewPage() {
  const seed = PERSONA_SEEDS["fullstack-engineer"];

  return (
    <ResumeEditorWorkspace
      mode="guest"
      initialTitle={`${seed.personalInfo.role} — Guest Draft`}
      initialTemplateId="white-minimalist-timeline"
      initialAccentColor="#334155"
      initialTargetRole={seed.personalInfo.role}
      initialJobDescription=""
      initialAtsScore={null}
      initialData={seed}
    />
  );
}

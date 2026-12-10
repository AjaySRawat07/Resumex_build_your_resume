import type { AtsAnalysisResult } from "@/actions/ai";
import type { ResumeData, ResumeSectionKey } from "@/types/resume";

export type EditorTabMode = ResumeSectionKey | "profile" | "jd-match";

export type SaveStatus = "idle" | "saving" | "saved" | "error" | "local";

export interface ResumeEditorInitialProps {
  mode: "cloud" | "guest";
  resumeId?: string;
  initialTitle: string;
  initialTemplateId: string;
  initialAccentColor: string;
  initialTargetRole: string;
  initialJobDescription: string;
  initialAtsScore: number | null;
  initialAtsFeedback?: AtsAnalysisResult | null;
  initialData: ResumeData;
}

import type { AtsAnalysisResult } from "@/actions/ai";
import type {
  ResumeData,
  ResumeDesignConfig,
  ResumeSectionKey,
} from "@/types/resume";

export type EditorTabMode = ResumeSectionKey | "profile" | "jd-match" | "design";

export type SaveStatus = "idle" | "saving" | "saved" | "error" | "local";

export interface ResumeEditorInitialProps {
  mode: "cloud" | "guest";
  resumeId?: string;
  initialUpdatedAt?: string;
  initialTitle: string;
  initialTemplateId: string;
  initialAccentColor: string;
  initialDesignConfig?: ResumeDesignConfig;
  initialTargetRole: string;
  initialJobDescription: string;
  initialAtsScore: number | null;
  initialAtsFeedback?: AtsAnalysisResult | null;
  initialData: ResumeData;
}

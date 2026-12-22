import type { Metadata } from "next";
import { FileWarning } from "lucide-react";
import { TaskState } from "@/components/shared/TaskState";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { AtsAnalysisResult } from "@/actions/ai";
import { getResumeByIdAction } from "@/actions/resume";
import { ResumeEditorWorkspace } from "@/components/editor/ResumeEditorWorkspace";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Resume Editor",
  description:
    "Edit your cloud-synced resume with live A4 preview, hybrid ATS scoring, ATS X-Ray, and Fit to One Page.",
  robots: { index: false, follow: false },
};

export default async function CloudResumeEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getResumeByIdAction(id);

  if (!result.ok) {
    if (result.notFound) {
      notFound();
    }

    return (
      <TaskState icon={FileWarning} title="Unable to load resume" message={result.error}>
        <Button asChild>
          <Link href="/dashboard">My resumes</Link>
        </Button>
      </TaskState>
    );
  }

  const { resume } = result;
  const initialFeedback =
    resume.atsFeedback &&
    typeof resume.atsFeedback === "object" &&
    "score" in resume.atsFeedback
      ? (resume.atsFeedback as AtsAnalysisResult)
      : null;

  return (
    <ResumeEditorWorkspace
      mode="cloud"
      key={resume.id}
      initialUpdatedAt={resume.updatedAt}
      resumeId={resume.id}
      initialTitle={resume.title}
      initialTemplateId={resume.templateId}
      initialAccentColor={resume.accentColor}
      initialDesignConfig={resume.designConfig}
      initialTargetRole={resume.targetRole}
      initialJobDescription={resume.jobDescription}
      initialAtsScore={resume.atsScore}
      initialAtsFeedback={initialFeedback}
      initialData={resume.content}
    />
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import type { AtsAnalysisResult } from "@/actions/ai";
import { getResumeByIdAction } from "@/actions/resume";
import { EDITOR_CUSTOMIZER_SAMPLE } from "@/config/sample-data";
import { ResumeEditorWorkspace } from "@/components/editor/ResumeEditorWorkspace";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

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
      <main className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-6 dark:bg-background">
        <div className="max-w-md space-y-4 rounded-2xl border border-zinc-200/80 bg-white p-6 text-center shadow-card dark:border-zinc-800 dark:bg-card">
          <h1 className="text-lg font-bold text-[#0F172A] dark:text-white">
            Unable to load resume
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {result.error}
          </p>
          <Button asChild variant="outline">
            <Link href="/dashboard">Back to Resume Hub</Link>
          </Button>
        </div>
      </main>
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
      resumeId={resume.id}
      initialTitle={resume.title}
      initialTemplateId={resume.templateId}
      initialAccentColor={resume.accentColor}
      initialTargetRole={resume.targetRole}
      initialJobDescription={resume.jobDescription}
      initialAtsScore={
        resume.atsScore ?? EDITOR_CUSTOMIZER_SAMPLE.atsScore
      }
      initialAtsFeedback={initialFeedback}
      initialData={resume.content}
    />
  );
}

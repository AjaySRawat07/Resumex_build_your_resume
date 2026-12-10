import Link from "next/link";
import { notFound } from "next/navigation";
import type { AtsAnalysisResult } from "@/actions/ai";
import { getResumeByIdAction } from "@/actions/resume";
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
      <main className="flex min-h-screen items-center justify-center bg-canvas px-6 text-ink">
        <div className="max-w-md space-y-4 rounded-xl border border-hairline bg-surface p-6 text-center shadow-e2">
          <h1 className="font-display text-2xl font-semibold text-ink">
            Unable to load resume
          </h1>
          <p className="text-sm text-ink-muted">{result.error}</p>
          <Button asChild variant="outline">
            <Link href="/dashboard">Back to resume hub</Link>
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
      initialDesignConfig={resume.designConfig}
      initialTargetRole={resume.targetRole}
      initialJobDescription={resume.jobDescription}
      initialAtsScore={resume.atsScore}
      initialAtsFeedback={initialFeedback}
      initialData={resume.content}
    />
  );
}

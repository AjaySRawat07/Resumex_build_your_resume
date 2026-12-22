import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SignInButton } from "@clerk/nextjs";
import { toast } from "sonner";
import { createResumeFromParsedAction } from "@/actions/resume";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { loginPath } from "@/lib/access";
import type { ScanResult } from "./report";

export function ReportActions({
  result,
  job,
  signedIn,
  onBack,
}: {
  result: ScanResult;
  job: string;
  signedIn: boolean;
  onBack: () => void;
}) {
  const router = useRouter();
  const clerk = useClerkMounted();
  const [opening, setOpening] = useState(false);
  const { parsedResume, report } = result;

  async function openEditor() {
    if (!parsedResume || opening) return;
    setOpening(true);
    try {
      const { fullName, role } = parsedResume.personalInfo;
      const saved = await createResumeFromParsedAction({
        title: (fullName || "Uploaded") + " — " + (role || "Resume"),
        templateId: "white-minimalist-timeline",
        accentColor: "#334155",
        jobDescription: job.trim(),
        resumeData: parsedResume,
        atsScore: report.overallScore,
        atsFeedback: {
          score: report.overallScore,
          targeted: report.targeted,
          deterministicScore: report.deterministicScore,
          semanticScore: report.semanticScore,
          breakdown: report.breakdown,
          matchedKeywords: report.matchedKeywords,
          keywordScore: report.keywordMatch,
          formattingScore: report.atsFormatting,
          impactScore: report.quantifiedImpact,
          missingKeywords: report.missingKeywords,
          actionableFixes: report.actionableFixes,
        },
      });
      if (saved.ok) return router.push("/resume/" + saved.id);
      toast.error(saved.error);
    } catch {
      toast.error("Could not open the editor. Please retry.");
    }
    setOpening(false);
  }

  if (!report.isLiveScan)
    return (
      <Button onClick={onBack}>
        Check my resume <ArrowRight />
      </Button>
    );
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant={parsedResume ? "outline" : "default"}
        disabled={opening}
        onClick={onBack}
      >
        Edit inputs
      </Button>
      {parsedResume &&
        (signedIn ? (
          <Button loading={opening} onClick={openEditor}>
            Review edits <ArrowRight />
          </Button>
        ) : clerk ? (
          <SignInButton mode="modal">
            <Button>Sign in to edit</Button>
          </SignInButton>
        ) : (
          <Button asChild>
            <Link href={loginPath("/ats-checker")}>Sign in to edit</Link>
          </Button>
        ))}
    </div>
  );
}

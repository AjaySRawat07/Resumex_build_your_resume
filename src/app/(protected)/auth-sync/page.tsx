"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TaskState } from "@/components/shared/TaskState";
import { CloudAlert, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { importGuestDraftAction } from "@/actions/resume";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import {
  normalizeResumeDesign,
  PERSONA_SEEDS,
  type ResumeData,
  type ResumeDesignConfig,
} from "@/types/resume";
import { Button } from "@/components/ui/button";

interface StoredDraftShape {
  state?: {
    targetRole?: string;
    jobDescription?: string;
    templateId?: string;
    accentColor?: string;
    designConfig?: Partial<ResumeDesignConfig>;
    resumeData?: ResumeData;
  };
}

export default function AuthSyncPage() {
  const router = useRouter();
  const resetDraft = useGuestResumeStore((s) => s.resetDraft);
  const hasStartedRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    async function syncGuestDraftToCloud() {
      let draftState: StoredDraftShape["state"] | undefined;

      try {
        const raw = window.localStorage.getItem("resumix_guest_draft");
        if (raw) {
          const parsed = JSON.parse(raw) as StoredDraftShape;
          draftState = parsed?.state;
        }
      } catch {
        draftState = undefined;
      }

      if (!draftState?.resumeData) {
        router.replace("/resume/master");
        return;
      }

      const roleTitle =
        draftState.targetRole?.trim() ||
        draftState.resumeData.personalInfo.role ||
        "Master Resume";

      const candidateName = draftState.resumeData.personalInfo.fullName || "My Resume";

      const resolvedAccent = draftState.accentColor || "#334155";
      const resolvedDesign = normalizeResumeDesign(draftState.designConfig, resolvedAccent);

      const result = await importGuestDraftAction({
        title: `${candidateName} — ${roleTitle}`,
        templateId: draftState.templateId || "white-minimalist-timeline",
        themeConfig: {
          ...resolvedDesign,
          accentColor: resolvedAccent,
        },
        targetRole: roleTitle,
        jobDescription: draftState.jobDescription || "",
        resumeData: draftState.resumeData || PERSONA_SEEDS["fullstack-engineer"],
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }

      try {
        window.localStorage.removeItem("resumix_guest_draft");
        resetDraft();
      } catch {
        // Ignore storage cleanup issues
      }

      toast.success("Draft saved");
      router.replace(`/resume/${result.id}`);
    }

    void syncGuestDraftToCloud().catch(() => {
      setErrorMsg("Check your connection and return to your draft to try again.");
    });
  }, [router, resetDraft]);

  if (errorMsg) {
    return (
      <TaskState icon={CloudAlert} title="Couldn’t save this draft" message={errorMsg}>
        <Button asChild>
          <Link href="/editor-preview">Back to draft</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard">My resumes</Link>
        </Button>
      </TaskState>
    );
  }

  return (
    <TaskState
      pending
      icon={Loader2}
      title="Saving your draft"
      message="Your resume will open when it’s saved."
    />
  );
}

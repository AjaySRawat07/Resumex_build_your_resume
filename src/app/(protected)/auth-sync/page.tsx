"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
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

      const candidateName =
        draftState.resumeData.personalInfo.fullName || "My Resume";

      const resolvedAccent = draftState.accentColor || "#334155";
      const resolvedDesign = normalizeResumeDesign(
        draftState.designConfig,
        resolvedAccent
      );

      const result = await importGuestDraftAction({
        title: `${candidateName} — ${roleTitle}`,
        templateId: draftState.templateId || "white-minimalist-timeline",
        themeConfig: {
          ...resolvedDesign,
          accentColor: resolvedAccent,
        },
        targetRole: roleTitle,
        jobDescription: draftState.jobDescription || "",
        resumeData:
          draftState.resumeData || PERSONA_SEEDS["fullstack-engineer"],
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

      toast.success("Your draft is now saved in the cloud!");
      router.replace(`/resume/${result.id}`);
    }

    void syncGuestDraftToCloud();
  }, [router, resetDraft]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6 text-ink">
      <div className="w-full max-w-md space-y-4 rounded-xl border border-hairline bg-surface p-8 text-center shadow-e3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-accent-tint text-accent-ink">
          {errorMsg ? (
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          )}
        </div>

        {errorMsg ? (
          <>
            <h1 className="font-display text-2xl font-semibold text-ink">
              Could not sync guest draft
            </h1>
            <p className="text-sm text-ink-muted">{errorMsg}</p>
            <div className="flex justify-center gap-3 pt-2">
              <Button asChild variant="outline">
                <Link href="/editor-preview">Back to draft</Link>
              </Button>
              <Button asChild variant="default">
                <Link href="/dashboard">Go to dashboard</Link>
              </Button>
            </div>
          </>
        ) : (
          <>
            <h1 className="font-display text-2xl font-semibold text-ink">
              Syncing your draft to the cloud...
            </h1>
            <p className="text-sm text-ink-muted">
              Saving your edits, template choice, and target job details to your
              account.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { importGuestDraftAction } from "@/actions/resume";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import { PERSONA_SEEDS, type ResumeData } from "@/types/resume";
import { Button } from "@/components/ui/button";

interface StoredDraftShape {
  state?: {
    targetRole?: string;
    jobDescription?: string;
    templateId?: string;
    accentColor?: string;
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

      const result = await importGuestDraftAction({
        title: `${candidateName} — ${roleTitle}`,
        templateId: draftState.templateId || "white-minimalist-timeline",
        themeConfig: {
          accentColor: draftState.accentColor || "#334155",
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
    <main className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-6 dark:bg-background">
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-200/80 bg-white p-8 text-center shadow-[0_24px_60px_-15px_rgba(15,23,42,0.12)] dark:border-zinc-800 dark:bg-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300">
          {errorMsg ? (
            <Sparkles className="h-6 w-6" />
          ) : (
            <Loader2 className="h-6 w-6 animate-spin" />
          )}
        </div>

        {errorMsg ? (
          <>
            <h1 className="text-lg font-bold text-[#0F172A] dark:text-white">
              Could not sync guest draft
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {errorMsg}
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Button asChild variant="outline">
                <Link href="/editor-preview">Back to Draft</Link>
              </Button>
              <Button asChild>
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-lg font-bold text-[#0F172A] dark:text-white">
              Syncing your Resumix draft to the cloud...
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Migrating your edits, template choice, and target job details to
              Supabase.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

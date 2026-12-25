"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FilePlus2, Files, Plus, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import type { SerializedResumeRecord } from "@/actions/resume";
import { streamAiText } from "@/lib/ai-stream-client";
import { CoverLetterDialog } from "@/components/dashboard/CoverLetterDialog";
import { AccountSettings } from "./AccountSettings";
import { DeleteResumeDialog } from "@/components/dashboard/DeleteResumeDialog";
import { TailorVariantDialog } from "@/components/dashboard/TailorVariantDialog";
import { Navbar } from "@/components/layout/Navbar";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { ResumeCard } from "./ResumeCard";

interface DashboardHubClientProps {
  initialMaster: SerializedResumeRecord | null;
  initialVariants: SerializedResumeRecord[];
  loadError?: string | null;
}

export function DashboardHubClient({
  initialMaster,
  initialVariants,
  loadError = null,
}: DashboardHubClientProps) {
  const clerkMounted = useClerkMounted();

  const [master, setMaster] = useState<SerializedResumeRecord | null>(initialMaster);
  const [variants, setVariants] = useState<SerializedResumeRecord[]>(initialVariants);

  const coverAbortRef = useRef<AbortController | null>(null);
  const [tailorOpen, setTailorOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [coverVariant, setCoverVariant] = useState<SerializedResumeRecord | null>(null);
  const [coverLetterText, setCoverLetterText] = useState("");
  const [coverSubject, setCoverSubject] = useState("");
  const [coverError, setCoverError] = useState<string | null>(null);
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);
  const [usageRefreshKey, setUsageRefreshKey] = useState(0);
  const [variantToDelete, setVariantToDelete] = useState<SerializedResumeRecord | null>(null);

  useEffect(() => {
    return () => coverAbortRef.current?.abort();
  }, []);

  const handleOpenCoverLetter = async (variant: SerializedResumeRecord) => {
    coverAbortRef.current?.abort();
    const controller = new AbortController();
    coverAbortRef.current = controller;

    setCoverVariant(variant);
    setCoverModalOpen(true);
    setIsGeneratingCover(true);
    setCoverError(null);
    setCoverLetterText("");
    setCoverSubject(
      `Application: ${variant.targetRole || variant.title}${
        variant.companyName ? ` — ${variant.companyName}` : ""
      }`
    );

    const result = await streamAiText(
      { feature: "cover_letter", resumeId: variant.id },
      {
        signal: controller.signal,
        onChunk: (accumulated) => setCoverLetterText(accumulated),
      }
    );

    if (controller !== coverAbortRef.current) return;
    setIsGeneratingCover(false);
    setUsageRefreshKey((k) => k + 1);

    if (!result.ok) {
      setCoverError(result.error);
      toast.error("Could not generate cover letter", {
        description: result.error,
      });
      return;
    }

    if (result.aborted) {
      toast.info("Stopped streaming cover letter");
    } else {
      toast.success("Cover letter drafted");
    }
  };

  const createCopy = (
    <Button variant="outline" onClick={() => setTailorOpen(true)}>
      <Sparkles /> Tailor a copy
    </Button>
  );

  return (
    <div className="studio min-h-screen bg-canvas">
      <Navbar controls={clerkMounted && <AccountSettings />} />
      <main id="main-content" tabIndex={-1} className="mx-auto w-[91%] max-w-[1110px] py-6 sm:py-11">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
          <h1 className="text-[26px] sm:text-[36px]">My resumes</h1>
          {master && (
            <div className="flex gap-2.5">
              <Button asChild variant="outline" className="hidden sm:inline-flex">
                <Link href="/ats-checker">
                  <Upload /> Upload PDF
                </Link>
              </Button>
              <Button asChild variant="outline" className="px-2.5 text-xs sm:px-4 sm:text-sm">
                <Link href="/onboarding">
                  <Plus /> New resume
                </Link>
              </Button>
            </div>
          )}
        </header>

        {loadError ? (
          <div
            role="alert"
            className="space-y-4 rounded-2xl border border-danger/30 bg-surface p-6"
          >
            <p>{loadError}</p>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </div>
        ) : !master ? (
          <section className="grid justify-items-center gap-5 rounded-2xl border border-hairline bg-surface px-4 py-16 shadow-e2">
            <FilePlus2 size={48} className="text-accent-ink" aria-hidden />
            <h2 className="text-center text-2xl">Create your first resume</h2>
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href="/onboarding">
                  <Plus /> New resume
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ats-checker">
                  <Upload /> Upload PDF
                </Link>
              </Button>
            </div>
          </section>
        ) : (
          <>
            <ResumeCard
              resume={master}
              onDelete={() => setVariantToDelete(master)}
              onShareChange={setMaster}
            />
            <section id="variants" aria-label="Tailored resumes" className="mt-7 sm:mt-9">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl sm:text-[22px]">Tailored resumes</h2>
                {variants.length > 0 && createCopy}
              </div>
              {variants.length ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {variants.map((variant) => (
                    <ResumeCard
                      key={variant.id}
                      resume={variant}
                      onCover={() => handleOpenCoverLetter(variant)}
                      onDelete={() => setVariantToDelete(variant)}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-accent-ink/40 p-5 text-center sm:flex-row sm:py-10 sm:text-left">
                  <span className="grid size-14 place-items-center rounded-2xl bg-accent-tint text-accent-ink">
                    <Files aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-lg">Applying for a specific job?</h3>
                    <p className="mt-1 text-sm text-ink-muted">
                      Tailor a copy and keep your main resume intact.
                    </p>
                  </div>
                  <div className="max-sm:w-full max-sm:[&_button]:w-full">{createCopy}</div>
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <TailorVariantDialog
        open={tailorOpen}
        onOpenChange={setTailorOpen}
        masterResumeId={master?.id ?? null}
      />

      <CoverLetterDialog
        open={coverModalOpen}
        onOpenChange={setCoverModalOpen}
        variant={coverVariant}
        subject={coverSubject}
        text={coverLetterText}
        isGenerating={isGeneratingCover}
        error={coverError}
        usageRefreshKey={usageRefreshKey}
        onTextChange={setCoverLetterText}
        onStop={() => coverAbortRef.current?.abort()}
        onRegenerate={handleOpenCoverLetter}
      />

      <DeleteResumeDialog
        variant={variantToDelete}
        onClose={() => setVariantToDelete(null)}
        master={Boolean(master && variantToDelete?.id === master.id)}
        onDeleted={(deletedId) => {
          if (deletedId === master?.id) window.location.reload();
          else setVariants((prev) => prev.filter((v) => v.id !== deletedId));
        }}
      />
    </div>
  );
}

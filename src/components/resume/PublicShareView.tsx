"use client";

import Link from "next/link";
import type { PublicResumeRecord } from "@/actions/resume";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";

interface PublicShareViewProps {
  resume: PublicResumeRecord;
}

export function PublicShareView({ resume }: PublicShareViewProps) {
  const candidateName = resume.content.personalInfo.fullName || "Candidate";
  const candidateRole =
    resume.content.personalInfo.role || resume.targetRole || "Public resume";

  return (
    <div className="min-h-screen bg-canvas px-4 pb-16 pt-6 text-ink sm:px-6">
      <header className="sticky top-4 z-30 mx-auto mb-7 flex max-w-[794px] flex-wrap items-center justify-between gap-3 rounded-lg border border-hairline bg-surface/95 px-4 py-2.5 shadow-e3 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 rounded-md pr-1 transition-opacity hover:opacity-85"
          >
            <ResumixLogoMark />
            <span className="font-display text-base font-semibold tracking-tight text-ink">
              Resumix
            </span>
          </Link>

          <span className="h-4 w-px bg-hairline" aria-hidden="true" />

          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ink">
              {candidateName}
            </p>
            <p className="truncate text-xs text-ink-muted">{candidateRole}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/onboarding"
            className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-accent-ink sm:inline-block"
          >
            Build free with Resumix
          </Link>

          <DownloadPdfButton
            data={resume.content}
            templateId={resume.templateId}
            accentColor={resume.accentColor}
            designConfig={resume.designConfig}
            label="Download PDF"
          />
        </div>
      </header>

      <main className="a4-paper-sheet mx-auto max-w-[794px] overflow-hidden rounded-sm border border-hairline shadow-e4">
        <ScaledTemplatePreview
          templateId={resume.templateId}
          data={resume.content}
          accentColor={resume.accentColor}
          designConfig={resume.designConfig}
          initialScale={1}
        />
      </main>
    </div>
  );
}

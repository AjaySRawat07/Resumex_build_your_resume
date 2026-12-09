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
    resume.content.personalInfo.role || resume.targetRole || "Public Resume";

  return (
    <div className="min-h-screen bg-[#FAF9F6] px-4 pb-16 pt-6 text-[#0F172A] sm:px-6 dark:bg-background">
      {/* Minimal Floating Recruiter Bar */}
      <header className="sticky top-4 z-30 mx-auto mb-7 flex max-w-[794px] flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/90 bg-white/95 px-4 py-2.5 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.12)] backdrop-blur-md dark:border-zinc-800 dark:bg-card/95">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg pr-1 transition-opacity hover:opacity-85"
          >
            <ResumixLogoMark />
            <span className="text-sm font-extrabold tracking-tight text-[#0F172A] dark:text-white">
              Resumix
            </span>
          </Link>

          <span className="h-4 w-px bg-zinc-200 dark:bg-zinc-700" />

          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[#0F172A] dark:text-white">
              {candidateName}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {candidateRole}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/onboarding"
            className="hidden text-xs font-semibold text-slate-500 transition-colors hover:text-[#4F46E5] sm:inline-block"
          >
            Build free with Resumix
          </Link>

          <DownloadPdfButton
            data={resume.content}
            templateId={resume.templateId}
            accentColor={resume.accentColor}
            label="Download PDF"
            className="h-9 rounded-xl px-4 text-xs font-semibold"
          />
        </div>
      </header>

      {/* Distraction-Free A4 Resume View */}
      <main className="mx-auto max-w-[794px] overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-[0_24px_70px_-18px_rgba(15,23,42,0.16)]">
        <ScaledTemplatePreview
          templateId={resume.templateId}
          data={resume.content}
          accentColor={resume.accentColor}
          initialScale={1}
        />
      </main>
    </div>
  );
}

"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import type { PublicResumeRecord } from "@/actions/resume";
import { useDocumentView } from "@/components/pdf/DocumentViewport";
import { TaskHeader } from "@/components/layout/TaskHeader";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { Button } from "@/components/ui/button";
import { SegmentPicker } from "@/components/ui/segment-picker";

const PdfPreview = dynamic(() => import("@/components/pdf/PdfPreview"), {
  loading: () => (
    <p role="status" className="text-center">
      Loading PDF…
    </p>
  ),
});

export function PublicShareView({ resume }: { resume: PublicResumeRecord }) {
  const [view, setView] = useState<"resume" | "pdf">("resume");
  const pdfView = useDocumentView();
  const [pages, setPages] = useState(1);
  const { content, templateId, accentColor, designConfig, targetRole } = resume;
  const pdf = { data: content, templateId, accentColor, designConfig };
  const role = content.personalInfo.role || targetRole;
  return (
    <div className="studio min-h-dvh bg-canvas">
      <TaskHeader>
        <Button variant="ghost" asChild className="hidden sm:inline-flex">
          <Link href="/onboarding">Build a resume</Link>
        </Button>
        <DownloadPdfButton {...pdf} size="default" compact />
      </TaskHeader>
      <main id="main-content" tabIndex={-1} className="mx-auto w-[92%] max-w-[794px] pt-6 pb-12 sm:pt-10">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 wrap-anywhere">
            <h1 className="text-[26px] sm:text-[32px]">
              {content.personalInfo.fullName || "Shared resume"}
            </h1>
            {role && <p className="mt-1 text-ink-muted">{role}</p>}
          </div>
          <div className="shrink-0 sm:w-56">
            <SegmentPicker
              label="Resume view"
              value={view}
              onChange={setView}
              options={[
                { value: "resume", label: "Resume" },
                { value: "pdf", label: "PDF pages" },
              ]}
            />
          </div>
        </div>
        {view === "pdf" ? (
          <div className="flex h-[max(360px,calc(100dvh-280px))] flex-col overflow-hidden rounded-2xl border border-hairline shadow-e1 sm:h-[max(360px,calc(100dvh-220px))]">
            <PdfPreview {...pdf} view={pdfView} onPageCount={setPages} />
          </div>
        ) : (
          <>
            {pages > 1 && (
              <Button variant="link" className="mb-3 px-0" onClick={() => setView("pdf")}>
                View all pages in the PDF
              </Button>
            )}
            <div className="a4-paper-sheet overflow-hidden rounded-lg border border-hairline shadow-e2">
              <ScaledTemplatePreview
                fullLength
                {...pdf}
                initialScale={1}
                onEstimatedPagesChange={setPages}
              />
            </div>
          </>
        )}
        <Button variant="ghost" asChild className="mt-4 w-full sm:hidden">
          <Link href="/onboarding">Build a resume</Link>
        </Button>
      </main>
    </div>
  );
}

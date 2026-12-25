import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CircleCheck,
  ClipboardPaste,
  FileText,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { loginPath } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { SegmentPicker } from "@/components/ui/segment-picker";
import { Textarea } from "@/components/ui/textarea";
import { ResumeUpload, pdfError } from "./ResumeUpload";
import type { ScanError } from "./report";

const sources = [
  { value: "pdf", label: "Upload PDF", icon: FileText },
  { value: "text", label: "Paste text", icon: ClipboardPaste },
] as const;
const field = { showCount: true, maxCount: 50000, maxLength: 50000, className: "h-44 sm:h-52" };
export type Draft = { mode: "pdf" | "text"; file: File | null; text: string; job: string };

export function Allowance({ remaining }: { remaining?: number }) {
  if (remaining === undefined) return null;
  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold sm:text-[13px]">
      <CircleCheck className="text-signal" size={16} aria-hidden />
      {remaining} free {remaining === 1 ? "check" : "checks"} left
    </span>
  );
}

export function ScanAlert({ error, onPaste }: { error: ScanError; onPaste?: () => void }) {
  return (
    <Notice error>
      {error.message}
      {error.code === "FREE_LIMIT_REACHED" && (
        <Link
          className="flex min-h-11 items-center font-bold underline"
          href={loginPath("/ats-checker")}
          prefetch={false}
        >
          Sign in to continue
        </Link>
      )}
      {onPaste && error.code.startsWith("PDF_") && (
        <button
          type="button"
          className="block min-h-11 text-left font-bold underline"
          onClick={onPaste}
        >
          Paste your resume text instead
        </button>
      )}
    </Notice>
  );
}

interface FormProps {
  draft: Draft;
  update: (change: Partial<Draft>) => void;
  error?: ScanError;
  onError: (error: ScanError) => void;
  remaining?: number;
  onScan: () => void;
  onSample: () => void;
}

export function CheckForm({
  draft,
  update,
  error,
  onError,
  remaining,
  onScan,
  onSample,
}: FormProps) {
  const { mode, file, text, job } = draft;
  const [expanded, setExpanded] = useState(Boolean(job));
  const resumeField = useRef<HTMLTextAreaElement>(null);
  const jobField = useRef<HTMLTextAreaElement>(null);
  const resumeError = error?.code === "RESUME_TOO_SHORT" && mode === "text";
  const jobError = error?.code === "JD_TOO_SHORT";
  useEffect(() => {
    if (resumeError) resumeField.current?.focus();
    if (jobError) jobField.current?.focus();
  }, [error, resumeError, jobError]);

  const Toggle = expanded ? Minus : Plus;
  function submit() {
    if (mode === "text" && text.trim().length < 40) {
      return onError({
        code: "RESUME_TOO_SHORT",
        message: "Paste at least 40 characters of resume text.",
      });
    }
    if (job.trim() && job.trim().length < 20) {
      setExpanded(true);
      return onError({
        code: "JD_TOO_SHORT",
        message: "Enter at least 20 characters or clear the job description.",
      });
    }
    onScan();
  }
  return (
    <div className="mx-auto w-[calc(100%-2rem)] max-w-2xl">
      <div className="mb-6 text-center sm:mb-7">
        <h1 className="text-[clamp(1.7rem,8vw,2rem)] sm:text-[42px]">Check your resume</h1>
        <p className="mt-3 text-[15px] text-ink-muted sm:text-[17px]">
          See your ATS score and what to fix first.
        </p>
      </div>
      <Card elevation="2" className="px-4 pt-4 pb-2 sm:px-8 sm:pt-7 sm:pb-4">
        <SegmentPicker
          label="Resume input source"
          value={mode}
          options={sources}
          onChange={(mode) => update({ mode })}
        />
        {mode === "pdf" ? (
          <ResumeUpload
            file={file}
            onFile={(next) => {
              const message = next && pdfError(next);
              if (message) return onError({ code: "PDF_INVALID", message });
              update({ file: next });
            }}
          />
        ) : (
          <Textarea
            {...field}
            ref={resumeField}
            error={resumeError ? error.message : undefined}
            wrapperClassName="mt-4"
            label="Paste resume text"
            placeholder="Paste your resume here"
            value={text}
            onChange={(e) => update({ text: e.target.value })}
          />
        )}
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="job-field"
          onClick={() => setExpanded(!expanded)}
          className="flex min-h-16 w-full items-center gap-2 text-left text-sm sm:text-[15px]"
        >
          <BriefcaseBusiness size={18} className="max-[365px]:hidden" aria-hidden />
          <strong>{job.trim() ? "Job description" : "Add job description"}</strong>
          {(!job.trim() || !expanded) && (
            <span className="text-xs text-ink-muted sm:text-[13px]">
              {job.trim() ? "Added" : "Optional"}
            </span>
          )}
          <Toggle size={20} className="ml-auto" aria-hidden />
        </button>
        <div hidden={!expanded} id="job-field" className="pb-5">
          <Textarea
            {...field}
            ref={jobField}
            error={jobError ? error.message : undefined}
            aria-label="Paste target job description"
            placeholder="Paste the job requirements"
            value={job}
            onChange={(e) => update({ job: e.target.value })}
          />
        </div>
        {error && !resumeError && !(jobError && expanded) && (
          <div className="mb-4">
            <ScanAlert error={error} onPaste={() => update({ mode: "text" })} />
          </div>
        )}
        {(mode === "text" || file) && (
          <Button size="lg" className="mb-5 w-full gap-2" onClick={submit}>
            {error?.code === "SERVICE_UNAVAILABLE" || error?.code === "NETWORK"
              ? "Retry"
              : "Scan resume"}
            <ArrowRight />
          </Button>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-hairline pt-2">
          <Allowance remaining={remaining} />
          <button
            onClick={onSample}
            className="ml-auto flex min-h-11 items-center gap-1 text-xs font-bold text-accent-ink hover:underline sm:text-[13px]"
          >
            View sample report <ArrowRight size={16} aria-hidden />
          </button>
        </div>
      </Card>
      <p className="mx-auto mt-5 flex max-w-[590px] items-start gap-2 px-2 text-xs leading-relaxed text-ink-muted sm:text-[13px]">
        <ShieldCheck size={17} aria-hidden className="mt-0.5 shrink-0" />
        For AI feedback, your resume and job description go to Gemini. OpenAI may process the
        same text as a backup if enabled.
      </p>
    </div>
  );
}

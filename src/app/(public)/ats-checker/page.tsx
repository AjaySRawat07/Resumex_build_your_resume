"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { createResumeFromParsedAction } from "@/actions/resume";
import { ShimmerButton } from "@/components/motion/ShimmerButton";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { CircularScore } from "@/components/shared/CircularScore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ATS_CHECKER_SAMPLE_PREVIEW } from "@/config/sample-data";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import type { ResumeData } from "@/types/resume";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

interface AtsReportState {
  overallScore: number;
  keywordMatch: number;
  atsFormatting: number;
  quantifiedImpact: number;
  missingKeywords: string[];
  actionableFixes: string[];
  verdictLabel: string;
  isLiveScan: boolean;
}

const SAMPLE_REPORT_STATE: AtsReportState = {
  overallScore: ATS_CHECKER_SAMPLE_PREVIEW.overallScore,
  keywordMatch:
    ATS_CHECKER_SAMPLE_PREVIEW.metrics.find((m) => m.id === "keywords")?.score ?? 82,
  atsFormatting:
    ATS_CHECKER_SAMPLE_PREVIEW.metrics.find((m) => m.id === "formatting")?.score ?? 96,
  quantifiedImpact:
    ATS_CHECKER_SAMPLE_PREVIEW.metrics.find((m) => m.id === "impact")?.score ?? 78,
  missingKeywords: [...ATS_CHECKER_SAMPLE_PREVIEW.missingKeywords],
  actionableFixes: [...ATS_CHECKER_SAMPLE_PREVIEW.actionableFixes],
  verdictLabel: ATS_CHECKER_SAMPLE_PREVIEW.matchLabel,
  isLiveScan: false,
};

function ClerkAuthSyncObserver({
  onChange,
}: {
  onChange: (signedIn: boolean) => void;
}) {
  const { isSignedIn } = useAuth();
  useEffect(() => {
    onChange(Boolean(isSignedIn));
  }, [isSignedIn, onChange]);
  return null;
}

export default function AtsCheckerPage() {
  const router = useRouter();
  const clerkMounted = useClerkMounted();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isSignedIn, setIsSignedIn] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isOpeningEditor, setIsOpeningEditor] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [report, setReport] = useState<AtsReportState | null>(null);
  const [parsedResume, setParsedResume] = useState<ResumeData | null>(null);

  const setGuestResumeData = useGuestResumeStore((s) => s.setResumeData);
  const setGuestJobDescription = useGuestResumeStore((s) => s.setJobDescription);
  const setGuestTargetRole = useGuestResumeStore((s) => s.setTargetRole);

  const acceptPdfFile = (file: File | undefined | null) => {
    if (!file) return;
    setScanError(null);

    if (file.type !== "application/pdf") {
      const msg = "Only standard PDF (.pdf) files are accepted.";
      setScanError(msg);
      toast.error("Invalid file format", { description: msg });
      return;
    }

    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      const msg = "Please upload a PDF smaller than 5 MB.";
      setScanError(msg);
      toast.error("File too large", { description: msg });
      return;
    }

    setSelectedFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    acceptPdfFile(file);
    e.target.value = "";
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    acceptPdfFile(file);
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setParsedResume(null);
    setScanError(null);
    setReport(null);
  };

  const handleScanResume = async () => {
    if (!selectedFile) {
      fileInputRef.current?.click();
      return;
    }

    setIsScanning(true);
    setScanError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("jobDescription", jobDescription.trim());

      const response = await fetch("/api/ai/parse-resume", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        error?: string;
        parsedResume?: ResumeData;
        atsReport?: {
          overallScore: number;
          keywordMatch: number;
          atsFormatting: number;
          quantifiedImpact: number;
          missingKeywords: string[];
          actionableFixes: string[];
          verdictLabel: string;
        };
      };

      if (!response.ok || !payload.parsedResume || !payload.atsReport) {
        const message =
          payload.error || "Unable to scan this PDF. Please try another file.";
        setScanError(message);
        toast.error("Scan failed", { description: message });
        return;
      }

      setParsedResume(payload.parsedResume);
      setReport({
        ...payload.atsReport,
        isLiveScan: true,
      });

      toast.success("AI ATS analysis complete", {
        description: `Scored ${payload.atsReport.overallScore}/100 (${payload.atsReport.verdictLabel}).`,
      });
    } catch {
      const msg = "Network error while analyzing your PDF. Please retry.";
      setScanError(msg);
      toast.error("Scan failed", { description: msg });
    } finally {
      setIsScanning(false);
    }
  };

  const handleAutoFixInEditor = async () => {
    if (isOpeningEditor) return;
    setIsOpeningEditor(true);

    try {
      if (parsedResume) {
        if (isSignedIn) {
          const result = await createResumeFromParsedAction({
            title: `${parsedResume.personalInfo.fullName || "Uploaded"} — ${
              parsedResume.personalInfo.role || "ATS Fixed"
            }`,
            templateId: "white-minimalist-timeline",
            accentColor: "#334155",
            jobDescription: jobDescription.trim(),
            atsScore: report?.isLiveScan ? report.overallScore : undefined,
            atsFeedback: report?.isLiveScan
              ? {
                  score: report.overallScore,
                  keywordScore: report.keywordMatch,
                  formattingScore: report.atsFormatting,
                  impactScore: report.quantifiedImpact,
                  missingKeywords: report.missingKeywords,
                  actionableFixes: report.actionableFixes,
                }
              : undefined,
            resumeData: parsedResume,
          });

          if (result.ok) {
            toast.success("Imported parsed resume into AI Studio");
            router.push(`/resume/${result.id}`);
            return;
          }
          toast.error("Could not save resume to cloud", {
            description: result.error,
          });
          setIsOpeningEditor(false);
          return;
        }

        // Guest flow: save parsed resume into Zustand localStorage and launch guest editor
        setGuestResumeData(parsedResume);
        setGuestJobDescription(jobDescription.trim());
        if (parsedResume.personalInfo.role) {
          setGuestTargetRole(parsedResume.personalInfo.role);
        }
        toast.success("Parsed resume ready in AI Editor");
        router.push("/editor-preview");
        return;
      }

      // Sample fallback flow when visitor clicks Auto-Fix before uploading a PDF
      if (jobDescription.trim()) {
        setGuestJobDescription(jobDescription.trim());
      }
      router.push("/editor-preview");
    } finally {
      setIsOpeningEditor(false);
    }
  };

  return (
    <div className="bg-[#FAF9F6] text-[#0F172A] dark:bg-background dark:text-foreground">
      {clerkMounted && <ClerkAuthSyncObserver onChange={setIsSignedIn} />}

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        {/* Centered Header matching Screen 6 */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
            FREE AI ATS RESUME CHECKER
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-[40px] sm:leading-[1.12] dark:text-white">
            Optimise your resume for ATS instantly.
          </h1>
          <p className="mt-2.5 text-sm text-[#475569] sm:text-base dark:text-slate-400">
            Get parsed, scored, and tailored for your dream role in seconds — zero
            sign-up required.
          </p>
        </div>

        {/* 2-Card Split Grid */}
        <div className="mt-9 grid gap-6 lg:grid-cols-2 lg:items-start">
          {/* Card 01: Upload & Target Job */}
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-[0_12px_36px_-16px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-white">
                Upload &amp; Target Job
              </h2>
              <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs font-semibold text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                01
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Upload PDF resume"
            />

            {/* Drag-and-Drop Zone */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                "mt-4 cursor-pointer rounded-xl border-2 border-dashed p-5 transition-colors",
                isDragging
                  ? "border-[#4F46E5] bg-[#EEF2FF]/70 dark:bg-indigo-950/30"
                  : selectedFile
                    ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-800/60 dark:bg-emerald-950/20"
                    : "border-zinc-200 bg-zinc-50/60 hover:border-[#4F46E5]/60 hover:bg-[#FAF9F6] dark:border-zinc-700 dark:bg-zinc-900/40"
              )}
            >
              {selectedFile ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-[#4F46E5] shadow-2xs dark:border-zinc-700 dark:bg-zinc-900">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                        Resume PDF attached
                      </p>
                      <p className="flex items-center gap-1.5 truncate text-xs text-slate-600 dark:text-slate-300">
                        <span className="truncate font-medium">
                          {selectedFile.name}
                        </span>
                        <span className="shrink-0 font-semibold text-[#10B981]">
                          ({(selectedFile.size / 1024).toFixed(0)} KB)
                        </span>
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove PDF"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearFile();
                    }}
                    className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-2 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-[#4F46E5] shadow-2xs dark:border-zinc-700 dark:bg-zinc-900">
                    <Upload className="h-4 w-4" />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-[#0F172A] dark:text-white">
                    Upload PDF drag-and-drop zone
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Click or drop any text-based PDF resume (max 5 MB)
                  </p>
                </div>
              )}
            </div>

            {scanError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{scanError}</span>
              </div>
            )}

            {/* Target JD */}
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="ats-jd-input"
                  className="text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                >
                  Paste Target Job Description
                </label>
                <span className="text-[11px] text-slate-400">Optional</span>
              </div>
              <Textarea
                id="ats-jd-input"
                rows={6}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job requirements, stack keywords, or role responsibilities to score targeted alignment..."
                className="resize-none rounded-xl border-zinc-200/90 bg-white text-xs leading-relaxed text-[#0F172A] dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-slate-100"
              />
            </div>

            {/* Bottom Actions */}
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <ShimmerButton
                type="button"
                disabled={isScanning}
                onClick={handleScanResume}
                className="h-10 flex-1 rounded-xl"
              >
                {isScanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Scanning PDF with AI...
                  </>
                ) : selectedFile ? (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Scan Resume
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Choose PDF &amp; Scan
                  </>
                )}
              </ShimmerButton>

              <Button
                type="button"
                variant="outline"
                disabled={isScanning}
                onClick={() => fileInputRef.current?.click()}
                className="h-10 cursor-pointer rounded-xl border-zinc-200 bg-zinc-50 text-xs font-semibold text-slate-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-300"
              >
                <Upload className="h-3.5 w-3.5" />
                {selectedFile ? "Re-upload PDF" : "Browse PDF"}
              </Button>
            </div>
          </section>

          {/* Card 02: Instant AI ATS Report */}
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-[0_12px_36px_-16px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-white">
                  Instant AI ATS Report
                </h2>
                {report && !report.isLiveScan && (
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                    Sample Preview
                  </span>
                )}
              </div>
              <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs font-semibold text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                02
              </span>
            </div>

            {isScanning ? (
              <div className="flex min-h-[340px] flex-col items-center justify-center space-y-3 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Parsing PDF sections &amp; scoring ATS match...
                </p>
                <p className="max-w-xs text-xs text-slate-500 dark:text-slate-400">
                  Gemini 2.5 Flash is extracting your work history, projects, and
                  missing role keywords.
                </p>
              </div>
            ) : !report ? (
              <div className="flex min-h-[340px] flex-col items-center justify-center space-y-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-200 bg-[#FAF9F6] text-[#4F46E5] dark:border-zinc-800 dark:bg-zinc-900">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Not scored yet
                  </p>
                  <p className="max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Upload your PDF resume on the left and click{" "}
                    <span className="font-semibold text-[#0F172A] dark:text-white">
                      Scan Resume
                    </span>{" "}
                    to get a real Gemini 2.5 Flash ATS breakdown.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setReport(SAMPLE_REPORT_STATE);
                    if (!jobDescription.trim()) {
                      setJobDescription(ATS_CHECKER_SAMPLE_PREVIEW.jobDescription);
                    }
                  }}
                  className="cursor-pointer rounded-lg border-zinc-200 bg-white text-xs font-semibold text-slate-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200"
                >
                  View Sample Report
                </Button>
              </div>
            ) : (
              <>
                <div className="mt-4 flex justify-center">
                  <CircularScore
                    score={report.overallScore}
                    label={report.verdictLabel}
                    size="lg"
                  />
                </div>

                {/* Progress Bars matching Screen 6 */}
                <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-300">
                        Keyword Match:
                      </span>
                      <span className="font-mono text-[#0F172A] dark:text-white">
                        {report.keywordMatch}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-[#4F46E5] transition-all duration-500"
                        style={{ width: `${report.keywordMatch}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-300">
                        ATS Formatting:
                      </span>
                      <span className="font-mono text-[#0F172A] dark:text-white">
                        {report.atsFormatting}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-[#10B981] transition-all duration-500"
                        style={{ width: `${report.atsFormatting}%` }}
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-300">
                        Quantified Impact:
                      </span>
                      <span className="font-mono text-[#0F172A] dark:text-white">
                        {report.quantifiedImpact}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-[#F59E0B] transition-all duration-500"
                        style={{ width: `${report.quantifiedImpact}%` }}
                      />
                    </div>
                  </div>
                </div>

                {report.missingKeywords.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Missing Keywords
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {report.missingKeywords.map((kw) => (
                        <Badge
                          key={kw}
                          variant="outline"
                          className="rounded-full border-indigo-200 bg-[#EEF2FF]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#4F46E5] dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300"
                        >
                          + {kw}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-white">
                    {report.actionableFixes.length} Actionable Fixes
                  </p>
                  <ul className="space-y-2">
                    {report.actionableFixes.map((fix, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs leading-relaxed text-[#475569] dark:text-slate-300"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                        <span>{fix}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5">
                  <ShimmerButton
                    type="button"
                    disabled={isOpeningEditor}
                    onClick={handleAutoFixInEditor}
                    className="h-11 w-full rounded-xl text-sm font-semibold"
                  >
                    {isOpeningEditor ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Opening AI Studio...
                      </>
                    ) : (
                      <>
                        <span>Auto-Fix in AI Editor</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </ShimmerButton>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { createResumeFromParsedAction } from "@/actions/resume";
import { ATS_CHECKER_SAMPLE_PREVIEW } from "@/config/sample-data";
import { clearDraft, loginPath, redirectExpiredSession } from "@/lib/access";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { MatchingRolesSection } from "@/components/shared/MatchingRolesSection";
import { ScoreRing } from "@/components/shared/ScoreRing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import type { RecommendedRole } from "@/server/ai/role-matcher";
import type { ResumeData } from "@/types/resume";

import { ScanProgress, ScoreBreakdown } from "@/components/shared/ScanProgress";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { readScanResponse } from "@/lib/scan-response";
import type { ScoreDetails } from "@/lib/scorecard";

interface GuestAllowanceState {
  limit: number;
  used: number;
  remaining: number;
}

interface AtsReportState extends Partial<ScoreDetails> {
  matchedKeywords?: string[];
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
  keywordMatch: ATS_CHECKER_SAMPLE_PREVIEW.metrics[0].score,
  atsFormatting: ATS_CHECKER_SAMPLE_PREVIEW.metrics[1].score,
  quantifiedImpact: ATS_CHECKER_SAMPLE_PREVIEW.metrics[2].score,
  missingKeywords: [...ATS_CHECKER_SAMPLE_PREVIEW.missingKeywords],
  actionableFixes: [...ATS_CHECKER_SAMPLE_PREVIEW.actionableFixes],
  verdictLabel: ATS_CHECKER_SAMPLE_PREVIEW.matchLabel,
  isLiveScan: false,
};

const SAMPLE_RECOMMENDED_ROLES: RecommendedRole[] = [
  {
    id: "frontend-developer",
    title: "Frontend Developer",
    matchScore: 84,
    summary:
      'Your experience with React, Next.js, and TypeScript aligns closely with Frontend Developer expectations, demonstrated by shipping responsive web interfaces and reusable UI components.',
    matchedSkills: ["React", "Next.js", "TypeScript", "Tailwind CSS"],
    targetJobDescription:
      "Frontend Developer responsible for building responsive, accessible web applications with React, Next.js, TypeScript, and Tailwind CSS, integrating REST APIs, and writing automated tests.",
  },
  {
    id: "backend-developer",
    title: "Backend Developer",
    matchScore: 79,
    summary:
      "Your experience with Node.js, PostgreSQL, and REST APIs aligns closely with Backend Developer responsibilities across data modeling, authentication, and service reliability.",
    matchedSkills: ["Node.js", "PostgreSQL", "REST APIs", "Prisma"],
    targetJobDescription:
      "Backend Developer to design and maintain scalable APIs, relational data models, authentication, and backend services using Node.js, Python, PostgreSQL, and Redis.",
  },
  {
    id: "full-stack-developer",
    title: "Full Stack Developer",
    matchScore: 88,
    summary:
      "Your end-to-end delivery across React, Next.js, Node.js, and PostgreSQL makes you a strong fit for Full Stack Developer roles owning features from schema to UI.",
    matchedSkills: ["React", "Next.js", "Node.js", "TypeScript", "PostgreSQL"],
    targetJobDescription:
      "Full Stack Developer to build and ship end-to-end features across React/Next.js frontend interfaces and Node.js/Python backend APIs with PostgreSQL and automated testing.",
  },
  {
    id: "devops-engineer",
    title: "DevOps Engineer",
    matchScore: 71,
    summary:
      "Your work automating CI/CD pipelines with GitHub Actions and maintaining Docker environments gives you a solid foundation for DevOps and deployment reliability workflows.",
    matchedSkills: ["Docker", "CI/CD", "GitHub Actions", "Observability"],
    targetJobDescription:
      "DevOps Engineer to automate CI/CD pipelines (GitHub Actions), containerize services with Docker and Kubernetes, and improve observability and cloud deployment reliability.",
  },
];

const MAX_FILE_BYTES = 5 * 1024 * 1024;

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
  const [guestAllowance, setGuestAllowance] =
    useState<GuestAllowanceState | null>(null);
  const [inputMode, setInputMode] = useState<"pdf" | "text">("pdf");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState<string>("");
  const [jobDescription, setJobDescription] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const scanRequest = useRef<AbortController | null>(null);
  const [preliminary, setPreliminary] = useState<ScoreDetails>();
  const [isScanning, setIsScanning] = useState(false);
  const [evaluatingRoleId, setEvaluatingRoleId] = useState<string | null>(null);
  const [isOpeningEditor, setIsOpeningEditor] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanErrorCode, setScanErrorCode] = useState<string | null>(null);
  const [scanWarning, setScanWarning] = useState<string | null>(null);

  const [report, setReport] = useState<AtsReportState | null>(null);
  const [parsedResume, setParsedResume] = useState<ResumeData | null>(null);
  const [recommendedRoles, setRecommendedRoles] = useState<RecommendedRole[]>(
    []
  );
  const [unlockedRoleIds, setUnlockedRoleIds] = useState<Set<string>>(
    () => new Set()
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/parse-resume", { method: "GET", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            guestAllowance?: GuestAllowanceState | null;
          } | null
        ) => {
          if (cancelled || !data) return;
          if (typeof data.authenticated === "boolean") {
            setIsSignedIn(data.authenticated);
          }
          if (data.authenticated) {
            setGuestAllowance(null);
          } else if (data.guestAllowance) {
            setGuestAllowance(data.guestAllowance);
          }
        }
      )
      .catch(() => {
        // Non-blocking status check
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setGuestResumeData = useGuestResumeStore((s) => s.setResumeData);
  const setGuestJobDescription = useGuestResumeStore(
    (s) => s.setJobDescription
  );
  const setGuestTargetRole = useGuestResumeStore((s) => s.setTargetRole);

  const acceptPdfFile = (file: File | undefined | null) => {
    if (!file) return;
    setScanError(null);
    setScanErrorCode(null);
    setScanWarning(null);

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      const msg = "Only standard PDF (.pdf) files are accepted.";
      setScanError(msg);
      setScanErrorCode("PDF_CORRUPT");
      toast.error("Invalid file format", { description: msg });
      return;
    }

    if (!file.size) {
      setScanError("The PDF is empty. Choose another file or paste your resume.");
      setScanErrorCode("PDF_CORRUPT");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      const msg = "Please upload a PDF smaller than 5 MB.";
      setScanError(msg);
      setScanErrorCode("PDF_TOO_LARGE");
      toast.error("File too large", { description: msg });
      return;
    }

    setInputMode("pdf");
    handleClearFile();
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
    resetReport();
  };

  const resetReport = () => {
    setParsedResume(null);
    setScanError(null);
    setScanErrorCode(null);
    setScanWarning(null);
    setReport(null);
    setRecommendedRoles([]);
    setUnlockedRoleIds(new Set());
  };

  const handleScanResume = async (
    overrideJobDescription?: string,
    roleId?: string
  ) => {
    const activeJd =
      typeof overrideJobDescription === "string"
        ? overrideJobDescription
        : jobDescription;

    if (inputMode === "pdf" && !selectedFile) {
      fileInputRef.current?.click();
      return;
    }

    if (inputMode === "text" && resumeText.trim().length < 40) {
      const msg =
        "Paste at least 40 characters of resume text so we can analyze your experience and skills.";
      setScanError(msg);
      setScanErrorCode("RESUME_TOO_SHORT");
      toast.error("Resume text too short", { description: msg });
      return;
    }

    const controller = new AbortController();
    scanRequest.current = controller;
    setPreliminary(undefined);
    setIsScanning(true);
    setEvaluatingRoleId(roleId ?? null);

    setScanError(null);
    setScanErrorCode(null);
    setScanWarning(null);

    try {
      const formData = new FormData();
      if (inputMode === "pdf" && selectedFile) {
        formData.append("file", selectedFile);
      } else {
        formData.append("resumeText", resumeText);
      }
      formData.append("jobDescription", activeJd);

      const response = await fetch("/api/ai/parse-resume", {
        method: "POST",
        signal: controller.signal,
        headers: { Accept: "application/x-ndjson" },
        body: formData,
      });

      const payload = (await readScanResponse(response, setPreliminary)) as {
        error?: string;
        code?: string;
        warning?: string;
        guestAllowance?: GuestAllowanceState;
        recommendedRoles?: RecommendedRole[];
        parsedResume?: ResumeData;
        atsReport?: Omit<AtsReportState, "isLiveScan">;
      };

      if (payload.guestAllowance) {
        setGuestAllowance(payload.guestAllowance);
      }

      if (
        response.status === 401 &&
        payload.code === "UNAUTHORIZED" &&
        isSignedIn
      ) {
        clearDraft();
        redirectExpiredSession(location.pathname + location.search);
        return;
      }

      if (!response.ok || !payload.atsReport) {
        const errMsg =
          payload.error ||
          "Unable to complete ATS analysis right now. Please try again.";
        setScanError(errMsg);
        setScanErrorCode(payload.code ?? null);
        toast.error(
          payload.code === "FREE_LIMIT_REACHED"
            ? "Free review limit reached"
            : "ATS scan failed",
          { description: errMsg }
        );
        return;
      }

      setJobDescription(activeJd);
      setParsedResume(payload.parsedResume ?? null);
      setScanWarning(payload.warning ?? null);
      setRecommendedRoles(payload.recommendedRoles ?? []);
      if (roleId) {
        setUnlockedRoleIds((prev) => new Set(prev).add(roleId));
      }
      setReport({
        ...payload.atsReport,
        isLiveScan: true,
      });

      requestAnimationFrame(() =>
        document
          .getElementById("scan-report")
          ?.scrollIntoView({ block: "start", behavior: "smooth" })
      );
      toast.success("Instant ATS report ready", {
        description: `Overall match: ${payload.atsReport.overallScore}/100`,
      });
    } catch {
      if (controller.signal.aborted) return;
      const msg = "Network error while analyzing your resume. Try again.";
      setScanError(msg);
      toast.error("Scan failed", { description: msg });
    } finally {
      scanRequest.current = null;
      setIsScanning(false);
      setEvaluatingRoleId(null);
    }
  };

  const handleEvaluateRecommendedRole = (role: RecommendedRole) => {
    const hasResumeInput =
      (inputMode === "pdf" && Boolean(selectedFile)) ||
      (inputMode === "text" && resumeText.trim().length >= 40);

    if (!isSignedIn && guestAllowance && guestAllowance.remaining <= 0) {
      const msg =
        "Only 2 free resume reviews are available without signing in. Please log in to continue.";
      setScanError(msg);
      setScanErrorCode("FREE_LIMIT_REACHED");
      toast.error("Free review limit reached", { description: msg });
      document
        .getElementById("ats-upload-card")
        ?.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }

    setJobDescription(role.targetJobDescription);


    if (!hasResumeInput) {
      toast.info(`Loaded ${role.title} target job description`, {
        description:
          "Upload a PDF or paste your resume text above and click Scan resume.",
      });
      document
        .getElementById("ats-upload-card")
        ?.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }

    void handleScanResume(role.targetJobDescription, role.id);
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

        setGuestResumeData(parsedResume);
        setGuestJobDescription(jobDescription.trim());
        if (parsedResume.personalInfo.role) {
          setGuestTargetRole(parsedResume.personalInfo.role);
        }
        toast.success("Parsed resume ready in editor");
        router.push("/editor-preview");
        return;
      }

      if (jobDescription.trim()) {
        setGuestJobDescription(jobDescription.trim());
      }
      router.push("/editor-preview");
    } finally {
      setIsOpeningEditor(false);
    }
  };

  return (
    <div className="bg-canvas text-ink">
      {clerkMounted && <ClerkAuthSyncObserver onChange={setIsSignedIn} />}

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">
        <header className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-medium text-signal">
            {isSignedIn
              ? "PDF & text ATS analyzer · Server-validated · Hybrid scoring"
              : guestAllowance
                ? `Free ATS check · ${guestAllowance.remaining} of ${guestAllowance.limit} free reviews left without sign-in`
                : "Free ATS check · First 2 resume reviews free without sign-in"}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            Optimise your resume for ATS instantly.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-ink-muted">
            Upload a text-based PDF or paste your resume text alongside a job
            description to inspect keyword gaps, formatting health, and
            quantified impact.
          </p>
        </header>

        <div className="mt-10 grid gap-6 lg:grid-cols-2 lg:items-start">
          {/* Card 01: Upload & Target Job */}
          <Card id="ats-upload-card" elevation="1" className="min-w-0 scroll-mt-24 p-6">
            <div className="flex items-center justify-between border-b border-hairline pb-3.5">
              <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
                Upload &amp; target job
              </h2>
              <span className="rounded-[var(--radius-xs)] border border-hairline bg-canvas px-2 py-0.5 font-mono text-xs font-semibold text-ink-muted">
                01
              </span>
            </div>

            <CardContent className="px-0 pb-0 pt-5">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload PDF resume"
              />

              <div
                role="group"
                aria-label="Resume input source"
                className="mb-4 grid grid-cols-2 gap-1.5 rounded-md border border-hairline bg-canvas p-1"
              >
                <button
                  type="button"
                  aria-pressed={inputMode === "pdf"}
                  onClick={() => {
                    if(inputMode!=="pdf")resetReport();
                    setInputMode("pdf");
                    setScanError(null);
                    setScanErrorCode(null);
                  }}
                  className={cn(
                    "cursor-pointer rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors",
                    inputMode === "pdf"
                      ? "bg-surface text-ink shadow-e0"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  Upload PDF
                </button>
                <button
                  type="button"
                  aria-pressed={inputMode === "text"}
                  onClick={() => {
                    if(inputMode!=="text")resetReport();
                    setInputMode("text");
                    setScanError(null);
                    setScanErrorCode(null);
                  }}
                  className={cn(
                    "cursor-pointer rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors",
                    inputMode === "text"
                      ? "bg-surface text-ink shadow-e0"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  Paste resume text
                </button>
              </div>

              {inputMode === "pdf" ? (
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
                    "cursor-pointer rounded-md border-2 border-dashed p-5 transition-colors",
                    isDragging
                      ? "border-accent-ink bg-accent-tint"
                      : selectedFile
                        ? "border-signal/40 bg-signal-tint"
                        : "border-hairline bg-canvas hover:border-accent-ink/60"
                  )}
                >
                  {selectedFile ? (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface text-accent-ink">
                          <FileText className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink">
                            Resume PDF attached
                          </p>
                          <p className="flex items-center gap-1.5 truncate text-xs text-ink-muted">
                            <span className="truncate font-medium text-ink">
                              {selectedFile.name}
                            </span>
                            <span className="shrink-0 font-mono font-semibold text-signal">
                              ({(selectedFile.size / 1024).toFixed(0)} KB)
                            </span>
                            <CheckCircle2
                              className="h-3.5 w-3.5 shrink-0 text-signal"
                              aria-hidden="true"
                            />
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Remove PDF"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClearFile();
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-2 text-center">
                      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-hairline bg-surface text-accent-ink">
                        <Upload className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <p className="mt-2.5 text-sm font-semibold text-ink">
                        Upload PDF drag-and-drop zone
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Click or drop any text-based PDF resume (max 5 MB)
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <Textarea
                  id="ats-resume-text-input"
                  label="Paste resume text"
                  hint="Paste plain text from your resume (summary, experience bullets, skills, and education)."
                  rows={12}
                  showCount
                  maxCount={50_000}
                  maxLength={50_000}
                  className="h-60 max-h-72 sm:h-72"
                  value={resumeText}
                  onChange={(e) => { if (report) resetReport(); setResumeText(e.target.value); }}
                  placeholder="Paste your full resume text here..."
                />
              )}

              {scanError && (
                <div
                  role="alert"
                  className={cn(
                    "mt-3 space-y-2.5 rounded-md border px-3 py-2.5 text-xs",
                    scanErrorCode === "FREE_LIMIT_REACHED"
                      ? "border-accent-ink/30 bg-accent-tint text-ink"
                      : "border-danger/25 bg-danger-tint text-danger"
                  )}
                >
                  <div className="flex items-start gap-2">
                    {scanErrorCode === "FREE_LIMIT_REACHED" ? (
                      <Lock
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-ink"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{scanError}</span>
                  </div>
                  {scanErrorCode === "FREE_LIMIT_REACHED" && (
                    <div className="pl-5">
                      <Button asChild variant="accent" size="xs">
                        <Link href={loginPath("/ats-checker")} prefetch={false}>
                          Sign in to continue
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  )}
                  {(scanErrorCode === "PDF_NO_TEXT" ||
                    scanErrorCode === "PDF_ENCRYPTED" ||
                    scanErrorCode === "PDF_CORRUPT") &&
                    inputMode === "pdf" && (
                      <div className="pl-5">
                        <button
                          type="button"
                          onClick={() => {
                            setInputMode("text");
                            setScanError(null);
                            setScanErrorCode(null);
                          }}
                          className="cursor-pointer font-semibold text-ink underline underline-offset-2 hover:text-accent-ink"
                        >
                          Paste your resume text instead →
                        </button>
                      </div>
                    )}
                </div>
              )}

              {scanWarning && (
                <div
                  role="status"
                  className="mt-3 flex items-start gap-2 rounded-md border border-warn/30 bg-warn-tint px-3 py-2 text-xs text-ink"
                >
                  <AlertTriangle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn"
                    aria-hidden="true"
                  />
                  <span>{scanWarning}</span>
                </div>
              )}

              <div className="mt-5">
                <Textarea
                  id="ats-jd-input"
                  label="Paste target job description"
                  hint="Optional. Enter at least 20 characters for a job-specific score."
                  rows={12}
                  showCount
                  maxCount={50_000}
                  maxLength={50_000}
                  className="h-60 max-h-72 sm:h-72"
                  value={jobDescription}
                  onChange={(e) => { if(report?.isLiveScan) resetReport(); setJobDescription(e.target.value); }}
                  placeholder="Paste the job requirements, stack keywords, or role responsibilities..."
                />
              </div>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Button
                  variant="accent"
                  size="lg"
                  loading={isScanning}
                  onClick={() => void handleScanResume()}
                  className="flex-1"
                >
                  {!isScanning &&
                    (inputMode === "text" || selectedFile ? (
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    ))}
                  {isScanning
                    ? "Analyzing resume..."
                    : inputMode === "text" || selectedFile
                      ? "Scan resume"
                      : "Choose PDF & scan"}
                </Button>

                {inputMode === "pdf" && (
                  <Button
                    variant="outline"
                    size="lg"
                    disabled={isScanning}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    {selectedFile ? "Replace PDF" : "Browse PDF"}
                  </Button>
                )}
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                Google Gemini processes your resume and job description for AI feedback. If configured, OpenAI may process the same text as a backup.
              </p>
            </CardContent>
          </Card>

          <Card id="scan-report" elevation="1" className="min-w-0 scroll-mt-24 p-6">
            <div className="flex items-center justify-between border-b border-hairline pb-3.5">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
                  Instant AI ATS report
                </h2>
                {report && !report.isLiveScan && (
                  <Badge variant="secondary">Sample preview</Badge>
                )}
              </div>
              <span className="rounded-[var(--radius-xs)] border border-hairline bg-canvas px-2 py-0.5 font-mono text-xs font-semibold text-ink-muted">
                02
              </span>
            </div>

            <CardContent className="px-0 pb-0 pt-5">
              {isScanning ? (
                <ScanProgress preliminary={preliminary} onCancel={() => scanRequest.current?.abort()} />
              ) : !report ? (
                <div className="flex min-h-[340px] flex-col items-center justify-center space-y-4 text-center">
                  <ScoreRing score={null} size="lg" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-ink">
                      Upload a PDF to run your audit
                    </p>
                    <p className="max-w-xs text-xs leading-relaxed text-ink-muted">
                      Attach your resume on the left and click{" "}
                      <span className="font-semibold text-ink">Scan resume</span>{" "}
                      to see your score and suggestions.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReport(SAMPLE_REPORT_STATE);
                      setRecommendedRoles(SAMPLE_RECOMMENDED_ROLES);
                      if (!jobDescription.trim()) {
                        setJobDescription(
                          ATS_CHECKER_SAMPLE_PREVIEW.jobDescription
                        );
                      }
                    }}
                  >
                    View sample report
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex justify-center">
                    <ScoreRing
                      score={report.overallScore}
                      label={report.verdictLabel}
                      size="lg"
                    />
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-ink-muted">Keyword match</span>
                        <span className="font-mono tabular-nums text-ink">
                          {report.keywordMatch}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-accent-ink transition-[width] duration-500"
                          style={{ width: `${report.keywordMatch}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-ink-muted">ATS formatting</span>
                        <span className="font-mono tabular-nums text-ink">
                          {report.atsFormatting}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-signal transition-[width] duration-500"
                          style={{ width: `${report.atsFormatting}%` }}
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-ink-muted">Quantified impact</span>
                        <span className="font-mono tabular-nums text-ink">
                          {report.quantifiedImpact}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-warn transition-[width] duration-500"
                          style={{ width: `${report.quantifiedImpact}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <ScoreBreakdown report={report} />
                  {report.isLiveScan && isSignedIn && <AiFeedback area="Resume scan" />}
                  {report.missingKeywords.length > 0 && (
                    <div className="mt-5">
                      <h3 className="text-xs font-semibold text-ink">
                        Missing keywords
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {report.missingKeywords.map((kw) => (
                          <Badge key={kw} variant="accent">
                            + {kw}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-5 space-y-2 border-t border-hairline pt-4">
                    <h3 className="text-xs font-semibold text-ink">
                      {report.actionableFixes.length} actionable fixes
                    </h3>
                    <ul className="space-y-2">
                      {report.actionableFixes.map((fix, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted"
                        >
                          <AlertTriangle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn"
                            aria-hidden="true"
                          />
                          <span>{fix}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6">
                    <Button
                      variant="default"
                      size="lg"
                      disabled={report.isLiveScan && !parsedResume}
                      loading={isOpeningEditor}
                      onClick={handleAutoFixInEditor}
                      className="w-full"
                    >
                      {isOpeningEditor
                        ? "Opening AI Studio..."
                        : "Auto-fix in AI Editor"}
                      {!isOpeningEditor && (
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {report && recommendedRoles.length > 0 && (
          <MatchingRolesSection
            roles={recommendedRoles}
            isSignedIn={isSignedIn}
            unlockedRoleIds={unlockedRoleIds}
            evaluatingRoleId={evaluatingRoleId}
            disabled={isScanning}
            onEvaluateRole={handleEvaluateRecommendedRole}
          />
        )}
      </main>
    </div>
  );
}

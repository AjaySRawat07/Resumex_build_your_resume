"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Show, UserButton } from "@clerk/nextjs";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileEdit,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { generateCoverLetterAction, type GeneratedCoverLetter } from "@/actions/ai";
import {
  createTailoredVariantAction,
  deleteResumeAction,
  togglePublicShareAction,
  type SerializedResumeRecord,
} from "@/actions/resume";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ShimmerButton } from "@/components/motion/ShimmerButton";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import { downloadResumePdf } from "@/components/pdf/generateResumePdf";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { AppSidebar } from "@/components/shared/AppSidebar";
import { AtsBadge } from "@/components/shared/AtsBadge";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

interface DashboardHubClientProps {
  initialMaster: SerializedResumeRecord | null;
  initialVariants: SerializedResumeRecord[];
  loadError?: string | null;
}

function formatRelativeTime(isoString: string): string {
  const updatedMs = new Date(isoString).getTime();
  if (!Number.isFinite(updatedMs)) return "Updated recently";
  const diffSeconds = Math.max(0, Math.floor((Date.now() - updatedMs) / 1000));
  if (diffSeconds < 60) return "Updated just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `Updated ${diffMinutes} ${diffMinutes === 1 ? "min" : "mins"} ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `Updated ${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `Updated ${diffDays} ${diffDays === 1 ? "day" : "days"} ago`;
  }
  return `Updated on ${new Date(updatedMs).toLocaleDateString()}`;
}

export function DashboardHubClient({
  initialMaster,
  initialVariants,
  loadError = null,
}: DashboardHubClientProps) {
  const router = useRouter();
  const clerkMounted = useClerkMounted();

  const [master, setMaster] = useState<SerializedResumeRecord | null>(
    initialMaster
  );
  const [variants, setVariants] =
    useState<SerializedResumeRecord[]>(initialVariants);
  const [togglingShare, setTogglingShare] = useState(false);

  // Tailor for New Job Modal state
  const [tailorOpen, setTailorOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isCreatingVariant, setIsCreatingVariant] = useState(false);

  // Cover Letter Modal state
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [coverVariant, setCoverVariant] =
    useState<SerializedResumeRecord | null>(null);
  const [coverLetterText, setCoverLetterText] = useState("");
  const [coverSubject, setCoverSubject] = useState("");
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);
  const [copiedCover, setCopiedCover] = useState(false);

  // PDF & Delete states
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [variantToDelete, setVariantToDelete] =
    useState<SerializedResumeRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleTogglePublicShare = async (checked: boolean) => {
    if (!master || togglingShare) return;
    setTogglingShare(true);

    const prevMaster = master;
    setMaster({ ...master, isPublic: checked });

    try {
      const result = await togglePublicShareAction(master.id, checked);
      if (!result.ok) {
        setMaster(prevMaster);
        toast.error("Could not update public link", {
          description: result.error,
        });
        return;
      }

      setMaster((curr) =>
        curr
          ? { ...curr, isPublic: result.isPublic, slug: result.slug }
          : curr
      );

      if (result.isPublic && result.slug) {
        const shareUrl = `${window.location.origin}/r/${result.slug}`;
        try {
          await navigator.clipboard.writeText(shareUrl);
          toast.success("Public resume link copied!", {
            description: `/r/${result.slug} is now live for recruiters.`,
          });
        } catch {
          toast.success("Public resume link activated", {
            description: `Share URL: /r/${result.slug}`,
          });
        }
      } else {
        toast.info("Public share link turned off", {
          description: "Your resume is now private.",
        });
      }
    } catch {
      setMaster(prevMaster);
      toast.error("Failed to update share settings.");
    } finally {
      setTogglingShare(false);
    }
  };

  const handleCreateVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!master || isCreatingVariant) return;

    const cleanCompany = companyName.trim();
    const cleanRole = targetRole.trim();
    if (!cleanCompany || !cleanRole) {
      toast.error("Please enter both Company Name and Target Role.");
      return;
    }

    setIsCreatingVariant(true);
    try {
      const result = await createTailoredVariantAction(master.id, {
        companyName: cleanCompany,
        targetRole: cleanRole,
        jobDescription: jobDescription.trim(),
      });

      if (!result.ok) {
        toast.error("Could not create variant", { description: result.error });
        setIsCreatingVariant(false);
        return;
      }

      toast.success(`Created tailored resume for ${cleanCompany}`);
      setTailorOpen(false);
      router.push(`/resume/${result.id}`);
    } catch {
      toast.error("Failed to create tailored variant.");
      setIsCreatingVariant(false);
    }
  };

  const handleOpenCoverLetter = async (variant: SerializedResumeRecord) => {
    setCoverVariant(variant);
    setCoverModalOpen(true);
    setIsGeneratingCover(true);
    setCopiedCover(false);
    setCoverLetterText("");
    setCoverSubject("");

    try {
      const result = await generateCoverLetterAction({ resumeId: variant.id });
      if (!result.ok) {
        toast.error("Could not generate cover letter", {
          description: result.error,
        });
        setIsGeneratingCover(false);
        return;
      }

      const generated: GeneratedCoverLetter = result.coverLetter;
      setCoverSubject(generated.subjectLine);
      setCoverLetterText(generated.fullText);
      toast.success("Cover letter tailored to your job description");
    } catch {
      toast.error("Failed to generate AI cover letter.");
    } finally {
      setIsGeneratingCover(false);
    }
  };

  const handleCopyCoverLetter = async () => {
    if (!coverLetterText.trim()) return;
    const textToCopy = coverSubject
      ? `Subject: ${coverSubject}\n\n${coverLetterText}`
      : coverLetterText;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedCover(true);
      toast.success("Cover letter copied to clipboard");
      window.setTimeout(() => setCopiedCover(false), 2000);
    } catch {
      toast.error("Clipboard access denied — please copy manually.");
    }
  };

  const handleDownloadCoverTxt = () => {
    if (!coverLetterText.trim() || !coverVariant) return;
    const textToSave = coverSubject
      ? `Subject: ${coverSubject}\n\n${coverLetterText}`
      : coverLetterText;
    const safeCompany = (coverVariant.companyName || "Cover_Letter")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const blob = new Blob([textToSave], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeCompany}_Cover_Letter_Resumix.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadVariantPdf = async (variant: SerializedResumeRecord) => {
    if (downloadingPdfId) return;
    setDownloadingPdfId(variant.id);
    try {
      const savedName = await downloadResumePdf({
        data: variant.content,
        templateId: variant.templateId,
        accentColor: variant.accentColor,
      });
      toast.success("Downloaded tailored PDF", { description: savedName });
    } catch {
      toast.error("Could not export PDF for this variant.");
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!variantToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const result = await deleteResumeAction(variantToDelete.id);
      if (!result.ok) {
        toast.error("Delete failed", { description: result.error });
        setIsDeleting(false);
        return;
      }

      setVariants((prev) => prev.filter((v) => v.id !== variantToDelete.id));
      toast.success("Deleted tailored variant");
      setVariantToDelete(null);
    } catch {
      toast.error("Could not delete resume.");
    } finally {
      setIsDeleting(false);
    }
  };

  const masterLabel = master
    ? `Master Resume — ${master.content.personalInfo.fullName || master.title}${
        master.content.personalInfo.role
          ? ` (${master.content.personalInfo.role})`
          : ""
      }`
    : "";

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#0F172A] dark:bg-background dark:text-foreground">
      <AppSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="flex h-14 items-center justify-between border-b border-zinc-200/80 bg-[#FAF9F6]/90 px-4 md:hidden dark:border-zinc-800 dark:bg-card">
          <Link href="/" className="flex items-center gap-2">
            <ResumixLogoMark />
            <span className="font-bold text-[#0F172A] dark:text-white">
              Resumix <span className="text-[#4F46E5]">AI</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {clerkMounted && (
              <Show when="signed-in">
                <UserButton />
              </Show>
            )}
          </div>
        </header>

        {/* Mobile Quick Links Strip */}
        <nav
          aria-label="Mobile Navigation"
          className="flex items-center gap-2 overflow-x-auto border-b border-zinc-200/70 bg-white/80 px-4 py-2 md:hidden dark:border-zinc-800 dark:bg-card/80"
        >
          <Link
            href="/dashboard"
            className="shrink-0 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            Dashboard
          </Link>
          <Link
            href="/templates"
            className="shrink-0 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-300"
          >
            Templates
          </Link>
          <Link
            href="/ats-checker"
            className="shrink-0 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-300"
          >
            ATS Checker
          </Link>
          <a
            href="#variants"
            className="shrink-0 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-300"
          >
            Cover Letters
          </a>
        </nav>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
          {/* Top Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
                Your Resume Hub
              </h1>
              <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
                Manage your Master Resume, create job-tailored variants, and share
                recruiter links.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <ShimmerButton
                href="/onboarding"
                size="md"
                className="h-10 rounded-xl px-4 text-xs font-semibold sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                Create New Resume
              </ShimmerButton>

              <Button
                asChild
                variant="outline"
                className="h-10 cursor-pointer rounded-xl border-zinc-200 bg-white px-4 text-xs font-semibold text-[#0F172A] shadow-2xs hover:bg-zinc-50 sm:text-sm dark:border-zinc-700 dark:bg-card dark:text-slate-100"
              >
                <Link href="/ats-checker">
                  <Upload className="h-3.5 w-3.5" />
                  Upload PDF
                </Link>
              </Button>
            </div>
          </div>

          {loadError && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
              {loadError}
            </div>
          )}

          {/* Empty State OR Master Resume Featured Card */}
          {!master ? (
            <section className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center shadow-[0_12px_36px_-18px_rgba(15,23,42,0.08)] sm:p-12 dark:border-zinc-700 dark:bg-card">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300">
                <FileText className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#0F172A] dark:text-white">
                Create your Master Resume to get started
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#475569] dark:text-slate-400">
                Start with a guided role template or upload an existing PDF so AI
                can parse, score, and tailor it for every application.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <ShimmerButton href="/onboarding" size="md">
                  <Plus className="h-4 w-4" />
                  Create Master Resume
                </ShimmerButton>
                <Button
                  asChild
                  variant="outline"
                  className="h-10 rounded-xl border-zinc-200 bg-white px-4 text-sm font-semibold dark:border-zinc-700"
                >
                  <Link href="/ats-checker">
                    <Upload className="h-4 w-4" />
                    Upload &amp; Parse PDF
                  </Link>
                </Button>
              </div>
            </section>
          ) : (
            <>
              {/* Master Resume Featured Card */}
              <section
                aria-label="Master Resume"
                className="mt-7 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] sm:p-6 dark:border-zinc-800 dark:bg-card"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-4 sm:gap-5">
                    <Link
                      href={`/resume/${master.id}`}
                      className="group relative w-[86px] shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-transform hover:-translate-y-0.5 sm:w-[98px] dark:border-zinc-700"
                      title="Open Master Resume in AI Studio"
                    >
                      <ScaledTemplatePreview
                        templateId={master.templateId}
                        data={master.content}
                        accentColor={master.accentColor}
                        initialScale={0.123}
                      />
                    </Link>

                    <div className="min-w-0 space-y-2">
                      <div>
                        <Link
                          href={`/resume/${master.id}`}
                          className="text-base font-extrabold tracking-tight text-[#0F172A] transition-colors hover:text-[#4F46E5] sm:text-lg dark:text-white dark:hover:text-indigo-400"
                        >
                          {masterLabel}
                        </Link>
                        <p
                          suppressHydrationWarning
                          className="mt-0.5 text-xs text-slate-500 dark:text-slate-400"
                        >
                          {formatRelativeTime(master.updatedAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                          <span>Public Link Active</span>
                          <Switch
                            checked={master.isPublic}
                            disabled={togglingShare}
                            onCheckedChange={handleTogglePublicShare}
                            aria-label="Toggle public share link"
                          />
                        </label>

                        {master.isPublic && master.slug && (
                          <Link
                            href={`/r/${master.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                          >
                            <span>/r/{master.slug}</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-lg border-zinc-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200"
                        >
                          <Link href={`/resume/${master.id}`}>
                            <FileEdit className="h-3.5 w-3.5" />
                            Edit Master
                          </Link>
                        </Button>

                        <DownloadPdfButton
                          data={master.content}
                          templateId={master.templateId}
                          accentColor={master.accentColor}
                          variant="outline"
                          size="sm"
                          label="PDF"
                          className="h-8 rounded-lg px-2.5 text-xs font-semibold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center lg:pl-4">
                    <ShimmerButton
                      type="button"
                      size="md"
                      onClick={() => {
                        setCompanyName("");
                        setTargetRole(master.content.personalInfo.role || "");
                        setJobDescription("");
                        setTailorOpen(true);
                      }}
                      className="h-10 w-full rounded-xl px-5 text-sm font-semibold lg:w-auto"
                    >
                      <Sparkles className="h-4 w-4" />
                      Tailor for New Job
                    </ShimmerButton>
                  </div>
                </div>
              </section>

              {/* Job-Tailored Variants Grid */}
              <section id="variants" className="mt-9">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                    Job-Tailored Variants ({variants.length})
                  </h2>
                </div>

                {variants.length === 0 ? (
                  <div className="mt-4 rounded-2xl border border-dashed border-zinc-300 bg-white/80 p-8 text-center dark:border-zinc-700 dark:bg-card/60">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                      No job-tailored variants yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Click <span className="font-semibold text-[#4F46E5]">Tailor for New Job</span>{" "}
                      above to clone your Master Resume for a target company and JD.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {variants.map((variant) => {
                      const cardHeading =
                        variant.companyName && variant.targetRole
                          ? `${variant.companyName} — ${variant.targetRole}`
                          : variant.title;
                      const isPdfBusy = downloadingPdfId === variant.id;

                      return (
                        <article
                          key={variant.id}
                          className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_8px_24px_rgb(15,23,42,0.03)] transition-shadow hover:shadow-[0_12px_30px_rgb(15,23,42,0.07)] dark:border-zinc-800 dark:bg-card"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/resume/${variant.id}`}
                                className="line-clamp-1 text-sm font-extrabold text-[#0F172A] hover:text-[#4F46E5] dark:text-white dark:hover:text-indigo-400"
                                title={cardHeading}
                              >
                                {cardHeading}
                              </Link>
                              <button
                                type="button"
                                aria-label={`Delete ${cardHeading}`}
                                onClick={() => setVariantToDelete(variant)}
                                className="shrink-0 cursor-pointer rounded-md p-1 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="mt-3 flex items-start gap-3.5">
                              <Link
                                href={`/resume/${variant.id}`}
                                className="w-[74px] shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-2xs dark:border-zinc-700"
                              >
                                <ScaledTemplatePreview
                                  templateId={variant.templateId}
                                  data={variant.content}
                                  accentColor={variant.accentColor}
                                  initialScale={0.093}
                                />
                              </Link>

                              <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                                {variant.atsScore !== null ? (
                                  <AtsBadge score={variant.atsScore} />
                                ) : (
                                  <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                                    Ready to Score
                                  </span>
                                )}
                                <p
                                  suppressHydrationWarning
                                  className="text-xs text-slate-500 dark:text-slate-400"
                                >
                                  {formatRelativeTime(variant.updatedAt)}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* 3 Clean Action Buttons */}
                          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="h-9 cursor-pointer rounded-lg border-zinc-200 bg-zinc-50/70 px-2 text-xs font-semibold text-slate-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200"
                            >
                              <Link href={`/resume/${variant.id}`}>
                                <FileEdit className="h-3.5 w-3.5" />
                                Edit
                              </Link>
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenCoverLetter(variant)}
                              className="h-9 cursor-pointer rounded-lg border-zinc-200 bg-zinc-50/70 px-2 text-xs font-semibold text-slate-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span className="truncate">Cover Letter</span>
                            </Button>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isPdfBusy}
                              onClick={() => handleDownloadVariantPdf(variant)}
                              className="h-9 cursor-pointer rounded-lg border-zinc-200 bg-zinc-50/70 px-2 text-xs font-semibold text-slate-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200"
                            >
                              {isPdfBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              <span>{isPdfBusy ? "..." : "PDF"}</span>
                            </Button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* Tailor for New Job Modal */}
      <Dialog open={tailorOpen} onOpenChange={setTailorOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <Sparkles className="h-4 w-4 text-[#4F46E5]" />
              Tailor Resume for New Job
            </DialogTitle>
            <DialogDescription>
              Clone your Master Resume with the target company and Job Description
              pre-loaded inside the AI Studio.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateVariant} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label
                htmlFor="tailor-company"
                className="text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Company Name
              </label>
              <Input
                id="tailor-company"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Northstar Cloud"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tailor-role"
                className="text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Target Role
              </label>
              <Input
                id="tailor-role"
                required
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tailor-jd"
                className="text-xs font-semibold text-[#0F172A] dark:text-slate-200"
              >
                Job Description
              </label>
              <Textarea
                id="tailor-jd"
                rows={5}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job posting text so AI can match keywords and rewrite bullets..."
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTailorOpen(false)}
                disabled={isCreatingVariant}
              >
                Cancel
              </Button>
              <ShimmerButton
                type="submit"
                disabled={isCreatingVariant}
                className="h-9 rounded-lg px-4"
              >
                {isCreatingVariant ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create & Open Editor →"
                )}
              </ShimmerButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* AI Cover Letter Modal */}
      <Dialog open={coverModalOpen} onOpenChange={setCoverModalOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold">
              <FileText className="h-4 w-4 text-[#4F46E5]" />
              AI Cover Letter
              {coverVariant?.companyName ? ` — ${coverVariant.companyName}` : ""}
            </DialogTitle>
            <DialogDescription>
              Tailored automatically by Gemini 2.5 Flash using your resume
              metrics and target role details.
            </DialogDescription>
          </DialogHeader>

          {isGeneratingCover ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center space-y-3 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#4F46E5]" />
              <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                Drafting a tailored cover letter...
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Matching your quantified achievements to{" "}
                {coverVariant?.companyName || coverVariant?.targetRole || "the role"}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {coverSubject && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                  <span className="font-semibold text-slate-500">Subject: </span>
                  <span className="font-medium text-[#0F172A] dark:text-white">
                    {coverSubject}
                  </span>
                </div>
              )}

              <Textarea
                rows={12}
                value={coverLetterText}
                onChange={(e) => setCoverLetterText(e.target.value)}
                className={cn(
                  "resize-y text-xs leading-relaxed text-[#0F172A] dark:text-slate-100"
                )}
              />

              <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!coverVariant}
                  onClick={() => coverVariant && handleOpenCoverLetter(coverVariant)}
                  className="text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!coverLetterText.trim()}
                    onClick={handleDownloadCoverTxt}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download .txt
                  </Button>
                  <ShimmerButton
                    type="button"
                    size="sm"
                    disabled={!coverLetterText.trim()}
                    onClick={handleCopyCoverLetter}
                  >
                    {copiedCover ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Letter
                      </>
                    )}
                  </ShimmerButton>
                </div>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Variant Confirmation Modal */}
      <Dialog
        open={Boolean(variantToDelete)}
        onOpenChange={(open) => {
          if (!open) setVariantToDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete tailored variant?</DialogTitle>
            <DialogDescription>
              This permanently removes{" "}
              <span className="font-semibold text-[#0F172A] dark:text-white">
                {variantToDelete?.companyName && variantToDelete?.targetRole
                  ? `${variantToDelete.companyName} — ${variantToDelete.targetRole}`
                  : variantToDelete?.title}
              </span>{" "}
              from your hub. Your Master Resume stays intact.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setVariantToDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Variant"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

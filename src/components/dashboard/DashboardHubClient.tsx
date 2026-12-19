"use client";

import { SocialReview } from "@/components/shared/SocialReview";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import {
  Download,
  ExternalLink,
  FileEdit,
  FileText,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  togglePublicShareAction,
  type SerializedResumeRecord,
} from "@/actions/resume";
import { streamAiText } from "@/lib/ai-stream-client";
import { CoverLetterDialog } from "@/components/dashboard/CoverLetterDialog";
import { AccountSettings } from "./AccountSettings";
import { DeleteResumeDialog } from "@/components/dashboard/DeleteResumeDialog";
import { TailorVariantDialog } from "@/components/dashboard/TailorVariantDialog";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import { downloadResumePdf } from "@/components/pdf/generateResumePdf";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { AppSidebar } from "@/components/shared/AppSidebar";
import { AtsBadge } from "@/components/shared/AtsBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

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
  const clerkMounted = useClerkMounted();

  const [master, setMaster] = useState<SerializedResumeRecord | null>(
    initialMaster
  );
  const [variants, setVariants] =
    useState<SerializedResumeRecord[]>(initialVariants);
  const [togglingShare, setTogglingShare] = useState(false);

  const coverAbortRef = useRef<AbortController | null>(null);
  const [tailorOpen, setTailorOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [coverVariant, setCoverVariant] =
    useState<SerializedResumeRecord | null>(null);
  const [coverLetterText, setCoverLetterText] = useState("");
  const [coverSubject, setCoverSubject] = useState("");
  const [coverError, setCoverError] = useState<string | null>(null);
  const [isGeneratingCover, setIsGeneratingCover] = useState(false);
  const [usageRefreshKey, setUsageRefreshKey] = useState(0);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [variantToDelete, setVariantToDelete] =
    useState<SerializedResumeRecord | null>(null);

  useEffect(() => {
    return () => coverAbortRef.current?.abort();
  }, []);

  const handleTogglePublicShare = async (checked: boolean) => {
    if (!master || togglingShare) return;
    setTogglingShare(true);

    const prevMaster = master;
    setMaster({ ...master, isPublic: checked });

    try {
      const result = await togglePublicShareAction(master.id, checked);
      if (!result.ok) {
        setMaster(prevMaster);
        toast.error("Could not update shared link", {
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
          toast.success("Shared link copied", {
            description: `/r/${result.slug} is now live for recruiters.`,
          });
        } catch {
          toast.success("Shared link enabled", {
            description: `Share URL: /r/${result.slug}`,
          });
        }
      } else {
        toast.info("Shared link turned off", {
          description: "Your resume is now private.",
        });
      }
    } catch {
      setMaster(prevMaster);
      toast.error("Could not update share settings. Try again.");
    } finally {
      setTogglingShare(false);
    }
  };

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

  const handleDownloadVariantPdf = async (variant: SerializedResumeRecord) => {
    if (downloadingPdfId) return;
    setDownloadingPdfId(variant.id);
    try {
      const savedName = await downloadResumePdf({
        data: variant.content,
        templateId: variant.templateId,
        accentColor: variant.accentColor,
        designConfig: variant.designConfig,
      });
      toast.success("Downloaded tailored PDF", { description: savedName });
    } catch {
      toast.error("Could not export PDF for this variant.");
    } finally {
      setDownloadingPdfId(null);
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
    <div className="flex min-h-screen bg-canvas text-ink">
      <AppSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="flex h-14 items-center justify-between border-b border-hairline bg-canvas/95 px-4 backdrop-blur-md md:hidden">
          <Link href="/" className="flex items-center gap-2">
            <ResumixLogoMark />
            <span className="font-display text-lg font-semibold text-ink">
              Resumix
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {clerkMounted && (
              <Show when="signed-in">
                <AccountSettings />
                <UserButton />
              </Show>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 lg:py-10">
          {/* Page Header */}
          <div className="mb-8 flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Your Resume Hub
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Manage your master resume, tailored job variants, and shareable
                recruiter links.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button asChild variant="default">
                <Link href="/onboarding">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create new resume
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/ats-checker">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Upload PDF
                </Link>
              </Button>
            </div>
          </div>

          {loadError && (
            <div
              role="alert"
              className="mb-6 rounded-md border border-danger/25 bg-danger-tint px-4 py-3 text-sm text-danger"
            >
              {loadError}
            </div>
          )}

          {!master ? (
            <EmptyState
              icon={FileText}
              title="Build your master resume"
              description="Start from a guided template or upload an existing PDF. Once saved, branch tailored variants for every job you apply to."
              action={
                <>
                  <Button asChild variant="default">
                    <Link href="/onboarding">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Create master resume
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/ats-checker">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      Upload existing PDF
                    </Link>
                  </Button>
                </>
              }
            />
          ) : (
            <>
              {/* Master Resume Featured Card */}
              <section aria-label="Master resume" className="mb-10">
                <Card elevation="2">
                  <CardContent className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-4 sm:gap-5">
                      <Link
                        href={`/resume/${master.id}`}
                        aria-label={`Open ${masterLabel} in editor`}
                        className="a4-paper-sheet w-[88px] shrink-0 overflow-hidden rounded-sm border border-hairline shadow-e1 transition-transform duration-150 hover:scale-[1.02] sm:w-[96px]"
                      >
                        <ScaledTemplatePreview
                          templateId={master.templateId}
                          data={master.content}
                          accentColor={master.accentColor}
                          designConfig={master.designConfig}
                          initialScale={0.12}
                        />
                      </Link>

                      <div className="min-w-0 space-y-2.5 pt-0.5">
                        <div>
                          <Link
                            href={`/resume/${master.id}`}
                            className="font-display text-xl font-semibold tracking-tight text-ink transition-colors hover:text-accent-ink"
                          >
                            {masterLabel}
                          </Link>
                          <p
                            suppressHydrationWarning
                            className="mt-0.5 text-xs text-ink-muted"
                          >
                            {formatRelativeTime(master.updatedAt)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <label
                            htmlFor="master-public-share"
                            className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink"
                          >
                            <span>Shared link active (sign-in required)</span>
                            <Switch
                              id="master-public-share"
                              checked={master.isPublic}
                              disabled={togglingShare}
                              onCheckedChange={handleTogglePublicShare}
                            />
                          </label>

                          {master.isPublic && master.slug && (
                            <Link
                              href={`/r/${master.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] border border-signal/25 bg-signal-tint px-2 py-0.5 font-mono text-xs font-medium text-signal hover:underline"
                            >
                              /r/{master.slug}
                              <ExternalLink
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </Link>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/resume/${master.id}`}>
                              <FileEdit
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Edit master
                            </Link>
                          </Button>
                          <DownloadPdfButton
                            data={master.content}
                            templateId={master.templateId}
                            accentColor={master.accentColor}
                            designConfig={master.designConfig}
                            variant="outline"
                            size="sm"
                            label="Export PDF"
                          />
                          <Button variant="ghost" size="sm" className="text-danger" onClick={() => setVariantToDelete(master)}>
                            Delete master
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <Button
                        variant="accent"
                        size="lg"
                        onClick={() => setTailorOpen(true)}
                        className="w-full lg:w-auto"
                      >
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        Tailor for new job
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </section>

              {/* Job-Tailored Variants Grid */}
              <section id="variants" aria-label="Job-tailored variants">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                    Job-tailored variants ({variants.length})
                  </h2>
                </div>

                {variants.length === 0 ? (
                  <EmptyState
                    icon={Sparkles}
                    title="No job-tailored variants yet"
                    description="Click Tailor for new job above to clone your master resume for a specific company and job description."
                    action={
                      <Button
                        variant="accent"
                        size="sm"
                        onClick={() => setTailorOpen(true)}
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Create first variant
                      </Button>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {variants.map((variant) => {
                      const cardHeading =
                        variant.companyName && variant.targetRole
                          ? `${variant.companyName} — ${variant.targetRole}`
                          : variant.title;
                      const isPdfBusy = downloadingPdfId === variant.id;

                      return (
                        <Card
                          key={variant.id}
                          elevation="1"
                          interactive
                          className="flex flex-col justify-between p-4"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="line-clamp-1 text-sm font-semibold text-ink">
                                {cardHeading}
                              </h3>
                              <Button
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Delete ${cardHeading}`}
                                onClick={() => setVariantToDelete(variant)}
                                className="shrink-0 text-ink-muted hover:bg-danger-tint hover:text-danger"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>

                            <div className="mt-3 flex items-start gap-3.5">
                              <Link
                                href={`/resume/${variant.id}`}
                                aria-label={`Edit ${cardHeading}`}
                                className="a4-paper-sheet w-[74px] shrink-0 overflow-hidden rounded-sm border border-hairline shadow-e0"
                              >
                                <ScaledTemplatePreview
                                  templateId={variant.templateId}
                                  data={variant.content}
                                  accentColor={variant.accentColor}
                                  designConfig={variant.designConfig}
                                  initialScale={0.093}
                                />
                              </Link>

                              <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                                {variant.atsScore !== null ? (
                                  <AtsBadge score={variant.atsScore} />
                                ) : (
                                  <Badge variant="secondary">
                                    Not scored yet
                                  </Badge>
                                )}
                                <p
                                  suppressHydrationWarning
                                  className="text-xs text-ink-muted"
                                >
                                  {formatRelativeTime(variant.updatedAt)}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-hairline pt-3">
                            <Button asChild variant="outline" size="xs">
                              <Link href={`/resume/${variant.id}`}>
                                <FileEdit
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                Edit
                              </Link>
                            </Button>

                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => handleOpenCoverLetter(variant)}
                            >
                              <FileText
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span className="truncate">Cover</span>
                            </Button>

                            <Button
                              variant="outline"
                              size="xs"
                              loading={isPdfBusy}
                              onClick={() => handleDownloadVariantPdf(variant)}
                            >
                              {!isPdfBusy && (
                                <Download
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                              <span>{isPdfBusy ? "..." : "PDF"}</span>
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
          <SocialReview />
        </main>
      </div>

      {/* Extracted Modular Dialogs (F-22) */}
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

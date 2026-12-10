"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import {
  ArrowLeft,
  Briefcase,
  Check,
  ChevronDown,
  Cloud,
  FileText,
  FolderGit2,
  GraduationCap,
  Loader2,
  RefreshCw,
  Sparkles,
  User,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import type { AtsAnalysisResult } from "@/actions/ai";
import { updateResumeAction } from "@/actions/resume";
import { EDITOR_SECTIONS, type EditorSectionId } from "@/config/navigation";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import type { ResumeData } from "@/types/resume";
import {
  GALLERY_ACCENT_SWATCHES,
  getTemplateFromRegistry,
  TEMPLATE_REGISTRY,
} from "@/components/templates/registry";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ShimmerButton } from "@/components/motion/ShimmerButton";
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { CircularScore } from "@/components/shared/CircularScore";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import { JobDescriptionMatchPanel } from "@/components/editor/JobDescriptionMatchPanel";
import { SectionForms } from "@/components/editor/SectionForms";
import type {
  EditorTabMode,
  ResumeEditorInitialProps,
  SaveStatus,
} from "@/components/editor/types";

const SECTION_ICONS: Record<EditorSectionId, typeof User> = {
  profile: User,
  summary: FileText,
  experience: Briefcase,
  projects: FolderGit2,
  skills: Wrench,
  education: GraduationCap,
};

export function ResumeEditorWorkspace({
  mode,
  resumeId,
  initialTitle,
  initialTemplateId,
  initialAccentColor,
  initialTargetRole,
  initialJobDescription,
  initialAtsScore,
  initialAtsFeedback = null,
  initialData,
}: ResumeEditorInitialProps) {
  const clerkMounted = useClerkMounted();
  const guestStoreHydrated = useGuestResumeStore((s) => s.isHydrated);

  const [isHydrated, setIsHydrated] = useState(mode === "cloud");
  const [title, setTitle] = useState(initialTitle);
  const [templateId, setTemplateId] = useState(initialTemplateId);
  const [accentColor, setAccentColor] = useState(initialAccentColor);
  const [jobDescription, setJobDescription] = useState(initialJobDescription);
  const [atsScore, setAtsScore] = useState<number | null>(initialAtsScore);
  const [atsFeedback, setAtsFeedback] = useState<AtsAnalysisResult | null>(
    initialAtsFeedback
  );
  const [data, setData] = useState<ResumeData>(initialData);
  const [activeTab, setActiveTab] = useState<EditorTabMode>("jd-match");
  const [mobilePanel, setMobilePanel] = useState<
    "editor" | "ai-match" | "preview"
  >("ai-match");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(
    mode === "cloud" ? "saved" : "local"
  );

  // Hydrate guest draft from Zustand store exactly once (prevents write-back loops)
  const hasHydratedGuestRef = useRef(false);
  useEffect(() => {
    if (mode !== "guest" || hasHydratedGuestRef.current) return;

    const applySnapshot = () => {
      if (hasHydratedGuestRef.current) return;
      const snap = useGuestResumeStore.getState();
      hasHydratedGuestRef.current = true;
      setTemplateId(snap.templateId);
      setAccentColor(snap.accentColor);
      setData(snap.resumeData);
      setJobDescription(snap.jobDescription || "");
      setTitle(
        snap.targetRole ? `${snap.targetRole} — Guest Draft` : initialTitle
      );
      setIsHydrated(true);
    };

    if (guestStoreHydrated) {
      applySnapshot();
      return;
    }

    const timer = setTimeout(applySnapshot, 60);
    return () => clearTimeout(timer);
  }, [mode, guestStoreHydrated, initialTitle]);

  // Debounced persist of guest edits back to Zustand store (300ms)
  const isFirstGuestWrite = useRef(true);
  useEffect(() => {
    if (mode !== "guest" || !isHydrated) return;

    if (isFirstGuestWrite.current) {
      isFirstGuestWrite.current = false;
      return;
    }

    const timer = setTimeout(() => {
      const store = useGuestResumeStore.getState();
      store.setTemplateId(templateId);
      store.setAccentColor(accentColor);
      store.setJobDescription(jobDescription);
      store.setResumeData(data);
    }, 300);

    return () => clearTimeout(timer);
  }, [mode, isHydrated, templateId, accentColor, jobDescription, data]);

  const persistCloudDraftRef = useRef<() => Promise<void>>(async () => {});

  const persistCloudDraft = useCallback(async () => {
    if (mode !== "cloud" || !resumeId) return;
    setSaveStatus("saving");
    try {
      const res = await updateResumeAction(resumeId, {
        title,
        templateId,
        themeConfig: { accentColor },
        jobDescription,
        atsScore,
        atsFeedback,
        content: data,
      });

      if (res.ok) {
        setSaveStatus("saved");
      } else {
        setSaveStatus("error");
        toast.error("Auto-save failed", {
          description: res.error || "Click Retry to save your latest changes.",
          action: {
            label: "Retry",
            onClick: () => void persistCloudDraftRef.current(),
          },
        });
      }
    } catch {
      setSaveStatus("error");
      toast.error("Auto-save failed", {
        description: "Network issue while saving. Click Retry to sync.",
        action: {
          label: "Retry",
          onClick: () => void persistCloudDraftRef.current(),
        },
      });
    }
  }, [
    mode,
    resumeId,
    title,
    templateId,
    accentColor,
    jobDescription,
    atsScore,
    atsFeedback,
    data,
  ]);

  useEffect(() => {
    persistCloudDraftRef.current = persistCloudDraft;
  }, [persistCloudDraft]);

  // Debounced auto-save (800ms) to Supabase in Cloud Mode (guarded by isHydrated)
  const isFirstCloudRender = useRef(true);
  useEffect(() => {
    if (mode !== "cloud" || !resumeId || !isHydrated) return;

    if (isFirstCloudRender.current) {
      isFirstCloudRender.current = false;
      return;
    }

    setSaveStatus("saving");
    const timer = setTimeout(() => {
      void persistCloudDraft();
    }, 800);

    return () => clearTimeout(timer);
  }, [mode, resumeId, isHydrated, persistCloudDraft]);

  const activeTemplate = getTemplateFromRegistry(templateId);

  const handleAddKeywordSkill = (keyword: string) => {
    const exists = data.skills.some((group) =>
      group.items.some((s) => s.toLowerCase() === keyword.toLowerCase())
    );
    if (!exists) {
      if (data.skills.length === 0) {
        setData({
          ...data,
          skills: [
            {
              id: `sk-${Date.now()}`,
              category: "Added from JD",
              items: [keyword],
            },
          ],
        });
      } else {
        setData({
          ...data,
          skills: data.skills.map((group, idx) =>
            idx === 0 ? { ...group, items: [...group.items, keyword] } : group
          ),
        });
      }
    }
  };

  const handleApplyFirstBulletRewrite = (newText: string) => {
    if (data.experience.length === 0) return;
    setData({
      ...data,
      experience: data.experience.map((exp, idx) =>
        idx === 0
          ? {
              ...exp,
              bullets:
                exp.bullets.length > 0
                  ? [newText, ...exp.bullets.slice(1)]
                  : [newText],
            }
          : exp
      ),
    });
  };

  const handleAtsResult = (result: AtsAnalysisResult) => {
    setAtsFeedback(result);
    setAtsScore(result.score);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] lg:flex-row dark:bg-background">
      {/* Left Narrow Sidebar (~220px) */}
      <aside className="hidden w-[220px] shrink-0 flex-col justify-between border-r border-zinc-200/80 bg-[#FAF9F6] print:hidden lg:flex dark:border-zinc-800 dark:bg-sidebar">
        <div>
          <div className="flex h-16 items-center px-5">
            <Link href="/" className="flex items-center gap-2.5">
              <ResumixLogoMark />
              <span className="text-[17px] font-extrabold tracking-[-0.03em] text-[#0F172A] dark:text-white">
                Resumix <span className="text-[#4F46E5]">AI</span>
              </span>
            </Link>
          </div>

          <nav aria-label="Resume Sections" className="space-y-1 px-3 py-2">
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={cn(
                "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-colors",
                activeTab === "profile"
                  ? "bg-[#EEF2FF] font-semibold text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
                  : "text-[#1E293B] hover:bg-[#F0ECE3]/70 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-white"
              )}
            >
              <User className="h-4 w-4" />
              <span>Profile</span>
            </button>

            {EDITOR_SECTIONS.filter((s) => s.id !== "profile").map((sec) => {
              const Icon = SECTION_ICONS[sec.id];
              const isActive = activeTab === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveTab(sec.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-colors",
                    isActive
                      ? "bg-[#EEF2FF] font-semibold text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
                      : "text-[#1E293B] hover:bg-[#F0ECE3]/70 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setActiveTab("jd-match")}
            className={cn(
              "h-11 w-full cursor-pointer justify-center gap-2 rounded-xl border-[#4F46E5]/40 bg-white text-xs font-semibold text-[#4F46E5] shadow-[0_6px_18px_-6px_rgba(79,70,229,0.22)] hover:bg-[#EEF2FF] dark:bg-zinc-900 dark:text-indigo-300",
              activeTab === "jd-match" &&
                "bg-[#EEF2FF] ring-2 ring-[#4F46E5]/20"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Job Description Match
          </Button>
        </div>
      </aside>

      {/* Main Studio Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Editor Bar */}
        <header className="flex h-16 items-center justify-between gap-2 border-b border-zinc-200/80 bg-[#FAF9F6]/90 px-3 backdrop-blur-md print:hidden sm:gap-3 sm:px-6 dark:border-zinc-800 dark:bg-background/90">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <Link
              href={mode === "cloud" ? "/dashboard" : "/templates"}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 shadow-2xs hover:text-[#0F172A] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {mode === "cloud" ? "Hub" : "Templates"}
            </Link>

            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Document Name"
              className="h-8 min-w-0 max-w-[130px] border-transparent bg-transparent px-1.5 text-sm font-bold text-[#0F172A] hover:border-zinc-200 focus:border-zinc-300 focus:bg-white sm:max-w-[220px] sm:px-2 dark:text-white dark:focus:bg-zinc-900"
            />
            <span className="hidden text-zinc-400 sm:inline">/</span>
            <span className="hidden text-xs font-medium text-zinc-500 sm:inline">
              Resume Editor
            </span>

            {/* Auto-Save Status Pill */}
            <span
              className={cn(
                "items-center gap-1.5 rounded-full border border-zinc-200/80 bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300",
                saveStatus === "error" ? "inline-flex" : "hidden sm:inline-flex"
              )}
            >
              {saveStatus === "saving" ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin text-[#4F46E5]" />
                  Saving...
                </>
              ) : saveStatus === "saved" ? (
                <>
                  <Check className="h-3 w-3 text-[#10B981]" />
                  Saved
                </>
              ) : saveStatus === "error" ? (
                <>
                  <span className="text-red-600 dark:text-red-400">
                    Save failed
                  </span>
                  <button
                    type="button"
                    onClick={() => void persistCloudDraft()}
                    className="inline-flex cursor-pointer items-center gap-0.5 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 hover:bg-red-100 dark:bg-red-950/60 dark:text-red-300"
                  >
                    <RefreshCw className="h-2.5 w-2.5" />
                    Retry
                  </button>
                </>
              ) : (
                <>
                  <Cloud className="h-3 w-3 text-zinc-400" />
                  Guest Draft
                </>
              )}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <ThemeToggle />
            {mode === "guest" ? (
              <GuestActionGate>
                <ShimmerButton size="sm" className="h-9 rounded-lg px-2.5 sm:px-3.5">
                  <Cloud className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Save to Cloud</span>
                  <span className="sm:hidden">Save</span>
                </ShimmerButton>
              </GuestActionGate>
            ) : (
              clerkMounted && (
                <Show when="signed-in">
                  <UserButton />
                </Show>
              )
            )}
          </div>
        </header>

        {/* Mobile < lg Tab Switcher (Editor | AI Match | Live Preview) */}
        <div className="flex items-center justify-center gap-2 border-b border-zinc-200/80 bg-white px-4 py-2.5 print:hidden lg:hidden dark:border-zinc-800 dark:bg-card">
          {(
            [
              ["editor", "Editor"],
              ["ai-match", "AI Match"],
              ["preview", "Live Preview"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMobilePanel(id);
                if (id === "ai-match") setActiveTab("jd-match");
                if (id === "editor" && activeTab === "jd-match")
                  setActiveTab("profile");
              }}
              className={cn(
                "flex-1 cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition-colors",
                mobilePanel === id
                  ? "bg-[#4F46E5] text-white"
                  : "bg-[#FAF9F6] text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Mobile Section Pills when in Editor tab */}
        {mobilePanel === "editor" && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-zinc-200/80 bg-[#FAF9F6] px-4 py-2 print:hidden lg:hidden">
            {EDITOR_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveTab(sec.id)}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-semibold",
                  activeTab === sec.id
                    ? "bg-[#4F46E5] text-white"
                    : "border border-zinc-200 bg-white text-zinc-600"
                )}
              >
                {sec.label}
              </button>
            ))}
          </div>
        )}

        {/* Center + Right Split Workspace */}
        <main className="grid flex-1 lg:grid-cols-[1fr_1fr] xl:grid-cols-[1.02fr_0.98fr]">
          {/* Center Panel: Section Forms OR Job Description Match */}
          <div
            className={cn(
              "p-5 print:hidden sm:p-6",
              mobilePanel === "preview" ? "hidden lg:block" : "block"
            )}
          >
            {activeTab === "jd-match" ? (
              <JobDescriptionMatchPanel
                mode={mode}
                data={data}
                jobDescription={jobDescription}
                atsFeedback={atsFeedback}
                onJobDescriptionChange={setJobDescription}
                onAtsResult={handleAtsResult}
                onAddKeywordSkill={handleAddKeywordSkill}
                onApplyFirstBulletRewrite={handleApplyFirstBulletRewrite}
              />
            ) : (
              <SectionForms
                mode={mode}
                activeSection={activeTab}
                data={data}
                targetRole={initialTargetRole}
                jobDescription={jobDescription}
                onChange={setData}
                onJumpToJdMatch={() => setActiveTab("jd-match")}
              />
            )}
          </div>

          {/* Right Panel: Floating Controls + Live A4 ScaledTemplatePreview */}
          <div
            className={cn(
              "border-t border-zinc-200/80 bg-[#EDE8DF]/75 p-5 sm:p-6 lg:border-l lg:border-t-0 dark:border-zinc-800 dark:bg-zinc-950/60 print:block print:border-0 print:bg-white print:p-0",
              mobilePanel === "preview" ? "block" : "hidden lg:block"
            )}
          >
            {/* Floating Toolbar matching snapshot */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.1)] print:hidden dark:border-zinc-800 dark:bg-card">
              {atsScore !== null ? (
                <CircularScore score={Math.min(100, atsScore)} size="sm" />
              ) : (
                <span className="inline-flex items-center gap-2 rounded-lg border border-zinc-200/90 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                  Not scored yet
                </span>
              )}

              <div className="flex items-center gap-2">
                {/* Template & Accent Popover */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9 cursor-pointer rounded-lg border-zinc-200/90 bg-white text-xs font-semibold text-[#0F172A] shadow-2xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                      <span>{activeTemplate.name}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-72 rounded-xl p-3">
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-[#0F172A] dark:text-white">
                        Switch Template ({TEMPLATE_REGISTRY.length})
                      </p>
                      <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
                        {TEMPLATE_REGISTRY.map((tpl) => {
                          const isCurrent = tpl.id === activeTemplate.id;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => {
                                setTemplateId(tpl.id);
                                setAccentColor(tpl.defaultAccentColor);
                              }}
                              className={cn(
                                "flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                                isCurrent
                                  ? "bg-[#EEF2FF] font-semibold text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300"
                                  : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
                              )}
                            >
                              <span>{tpl.name}</span>
                              {isCurrent && <Check className="h-3.5 w-3.5" />}
                            </button>
                          );
                        })}
                      </div>

                      <div className="border-t border-zinc-200/80 pt-2.5 dark:border-zinc-800">
                        <p className="mb-2 text-[11px] font-semibold text-zinc-500">
                          Accent Color
                        </p>
                        <div className="flex items-center gap-2">
                          {GALLERY_ACCENT_SWATCHES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={`Set accent ${sw.label}`}
                              onClick={() => setAccentColor(sw.hex)}
                              className={cn(
                                "h-6 w-6 cursor-pointer rounded-full transition-transform hover:scale-110",
                                accentColor === sw.hex &&
                                  "ring-2 ring-[#4F46E5] ring-offset-2"
                              )}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>

                <DownloadPdfButton
                  data={data}
                  templateId={templateId}
                  accentColor={accentColor}
                />
              </div>
            </div>

            {/* Live Scaled A4 Preview */}
            <div className="mx-auto max-w-[560px] overflow-hidden rounded-xl border border-zinc-200/90 bg-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.16)] print:max-w-none print:border-0 print:shadow-none">
              <ScaledTemplatePreview
                templateId={templateId}
                data={data}
                accentColor={accentColor}
                initialScale={0.68}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

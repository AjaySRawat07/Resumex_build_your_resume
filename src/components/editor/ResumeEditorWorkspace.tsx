"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Show, UserButton } from "@clerk/nextjs";
import {
  ArrowLeft,
  Bot,
  Briefcase,
  Check,
  ChevronDown,
  Cloud,
  Command,
  FileText,
  FolderGit2,
  GraduationCap,
  Highlighter,
  Loader2,
  Minimize2,
  Plus,
  Redo2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  User,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import type { AtsAnalysisResult } from "@/actions/ai";
import { rulesReport, type ResumeSnapshot } from "@/lib/tailoring";
import { updateResumeAction } from "@/actions/resume";
import { EDITOR_SECTIONS, type EditorSectionId } from "@/config/navigation";
import {
  canRedoHistory,
  canUndoHistory,
  createHistoryState,
  pushHistory,
  redoHistory,
  resetHistory,
  undoHistory,
  type HistoryState,
} from "@/lib/editor-history";
import {
  analyzeLiveKeywords,
  type FixBulletTarget,
} from "@/lib/keyword-highlight";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import {
  DEFAULT_RESUME_DESIGN,
  normalizeResumeDesign,
  type ResumeData,
  type ResumeDesignConfig,
} from "@/types/resume";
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
import { ResumixLogoMark } from "@/components/layout/Navbar";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import { downloadResumePdf } from "@/components/pdf/generateResumePdf";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { ScoreRing } from "@/components/shared/ScoreRing";
import { Skeleton } from "@/components/ui/skeleton";
import type { AtsXrayReport } from "@/lib/ats-xray-analyzer";
import { estimateResumePageCount } from "@/lib/fit-to-one-page";
import {
  applyAllCopilotOperations,
  applyCopilotOperation,
  computeResumeFingerprint,
  type CopilotOperation,
} from "@/lib/copilot-ops";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import { JobDescriptionMatchPanel } from "@/components/editor/JobDescriptionMatchPanel";
import type {
  EditorTabMode,
  ResumeEditorInitialProps,
  SaveStatus,
} from "@/components/editor/types";

function PanelLoadingFallback() {
  return (
    <div className="space-y-4 rounded-lg border border-hairline bg-surface p-6">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

const PdfPreview = dynamic(() => import("@/components/pdf/PdfPreview"), {
  ssr: false,
  loading: () => <p role="status">Loading PDF preview…</p>,
});

const SectionForms = dynamic(
  () =>
    import("@/components/editor/SectionForms").then((mod) => mod.SectionForms),
  { loading: () => <PanelLoadingFallback /> }
);

const DesignControlsPanel = dynamic(
  () =>
    import("@/components/editor/DesignControlsPanel").then(
      (mod) => mod.DesignControlsPanel
    ),
  { loading: () => <PanelLoadingFallback /> }
);

const AtsXrayPreviewPanel = dynamic(
  () =>
    import("@/components/editor/AtsXrayPreviewPanel").then(
      (mod) => mod.AtsXrayPreviewPanel
    ),
  { ssr: false, loading: () => <PanelLoadingFallback /> }
);

const CommandPalette = dynamic(
  () =>
    import("@/components/editor/CommandPalette").then(
      (mod) => mod.CommandPalette
    ),
  { ssr: false }
);

const CopilotPanel = dynamic(
  () =>
    import("@/components/editor/CopilotPanel").then((mod) => mod.CopilotPanel),
  { ssr: false }
);

const FitToOnePageDialog = dynamic(
  () =>
    import("@/components/editor/FitToOnePageDialog").then(
      (mod) => mod.FitToOnePageDialog
    ),
  { ssr: false }
);

const SECTION_ICONS: Record<EditorSectionId, typeof User> = {
  profile: User,
  summary: FileText,
  experience: Briefcase,
  projects: FolderGit2,
  skills: Wrench,
  education: GraduationCap,
};

const ResumeIntelligence = dynamic(
  () => import("./ResumeIntelligence").then((m) => m.ResumeIntelligence),
  { ssr: false }
);

export function ResumeEditorWorkspace({
  mode,
  resumeId,
  initialUpdatedAt,
  initialTitle,
  initialTemplateId,
  initialAccentColor,
  initialDesignConfig,
  initialTargetRole,
  initialJobDescription,
  initialAtsScore,
  initialAtsFeedback = null,
  initialData,
}: ResumeEditorInitialProps) {
  const router = useRouter();
  const clerkMounted = useClerkMounted();
  const guestStoreHydrated = useGuestResumeStore((s) => s.isHydrated);

  const [isHydrated, setIsHydrated] = useState(mode === "cloud");
  const [history, setHistory] = useState<HistoryState<ResumeSnapshot>>(() =>
    createHistoryState({
      jobDescription: initialJobDescription,
      title: initialTitle,
      templateId: initialTemplateId,
      accentColor: initialAccentColor,
      designConfig: normalizeResumeDesign(
        initialDesignConfig,
        initialAccentColor
      ),
      data: initialData,
    })
  );
  const { title, templateId, accentColor, designConfig, data, jobDescription } =
    history.present;
  const canUndo = canUndoHistory(history);
  const canRedo = canRedoHistory(history);

  const commitSnapshot = useCallback(
    (
      updater: (prev: ResumeSnapshot) => ResumeSnapshot,
      options?: { forceNewEntry?: boolean }
    ) => {
      setHistory((prev) =>
        pushHistory(prev, updater(prev.present), {
          forceNewEntry: options?.forceNewEntry,
        })
      );
    },
    []
  );

  const setTitle = useCallback(
    (nextTitle: string) =>
      commitSnapshot((prev) => ({ ...prev, title: nextTitle })),
    [commitSnapshot]
  );

  const setAccentColor = useCallback(
    (nextAccent: string) =>
      commitSnapshot(
        (prev) => ({
          ...prev,
          accentColor: nextAccent,
          designConfig: { ...prev.designConfig, accentColor: nextAccent },
        }),
        { forceNewEntry: true }
      ),
    [commitSnapshot]
  );

  const setDesignConfig = useCallback(
    (nextDesign: ResumeDesignConfig) =>
      commitSnapshot(
        (prev) => ({
          ...prev,
          designConfig: { ...nextDesign, accentColor: prev.accentColor },
        }),
        { forceNewEntry: true }
      ),
    [commitSnapshot]
  );

  const setTemplateAndAccent = useCallback(
    (nextTemplateId: string, nextAccent: string) =>
      commitSnapshot(
        (prev) => ({
          ...prev,
          templateId: nextTemplateId,
          accentColor: nextAccent,
          designConfig: { ...prev.designConfig, accentColor: nextAccent },
        }),
        { forceNewEntry: true }
      ),
    [commitSnapshot]
  );

  const setData = useCallback(
    (
      nextData: ResumeData | ((prev: ResumeData) => ResumeData),
      options?: { forceNewEntry?: boolean }
    ) =>
      commitSnapshot(
        (prev) => ({
          ...prev,
          data: typeof nextData === "function" ? nextData(prev.data) : nextData,
        }),
        options
      ),
    [commitSnapshot]
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => undoHistory(prev));
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((prev) => redoHistory(prev));
  }, []);

  const setJobDescription = (value: string) =>
    commitSnapshot((prev) => ({ ...prev, jobDescription: value }));
  const [savedRevision, setSavedRevision] = useState({
    snapshot: history.present,
    updatedAt: initialUpdatedAt ?? "",
  });
  const [review, setReview] = useState({
    data: initialData,
    jobDescription: initialJobDescription,
    score: initialAtsScore,
    feedback: initialAtsFeedback,
  });
  const applicable =
    review.data === data && review.jobDescription === jobDescription;
  const atsFeedback = applicable ? review.feedback : null;
  const atsScore = applicable ? review.score : null;
  const [activeTab, setActiveTab] = useState<EditorTabMode>("jd-match");
  const [mobilePanel, setMobilePanel] = useState<
    "editor" | "ai-match" | "preview"
  >("ai-match");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(
    mode === "cloud" ? "saved" : "local"
  );
  const [showKeywordHighlights, setShowKeywordHighlights] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotEverOpened, setCopilotEverOpened] = useState(false);
  const [fitDialogOpen, setFitDialogOpen] = useState(false);

  const openCopilot = useCallback(() => {
    setCopilotEverOpened(true);
    setCopilotOpen(true);
  }, []);
  const [htmlEstimatedPages, setHtmlEstimatedPages] = useState<number | null>(
    null
  );
  const [measuredPdfPages, setMeasuredPdfPages] = useState<{
    renderKey: string;
    pageCount: number;
  } | null>(null);
  const [previewViewMode, setPreviewViewMode] = useState<
    "human" | "xray" | "pdf"
  >("human");
  const [xrayReport, setXrayReport] = useState<AtsXrayReport | null>(null);
  const [xrayLoading, setXrayLoading] = useState(false);
  const [xrayError, setXrayError] = useState<string | null>(null);
  const [xrayScanKey, setXrayScanKey] = useState<string>("");
  const [selectedBulletTarget, setSelectedBulletTarget] =
    useState<FixBulletTarget | null>(null);
  const [fixRequestNonce, setFixRequestNonce] = useState(0);

  const currentRenderKey = useMemo(
    () =>
      JSON.stringify({
        templateId,
        accentColor,
        designConfig,
        data,
      }),
    [templateId, accentColor, designConfig, data]
  );

  const currentFingerprint = useMemo(
    () => computeResumeFingerprint(data, designConfig, accentColor),
    [data, designConfig, accentColor]
  );

  const handleApplyCopilotOp = useCallback(
    (op: CopilotOperation) => {
      commitSnapshot(
        (prev) => {
          const next = applyCopilotOperation(
            {
              data: prev.data,
              designConfig: prev.designConfig,
              accentColor: prev.accentColor,
            },
            op
          );
          return {
            ...prev,
            data: next.data,
            designConfig: next.designConfig,
            accentColor: next.accentColor,
          };
        },
        { forceNewEntry: true }
      );
    },
    [commitSnapshot]
  );

  const handleApplyAllCopilotOps = useCallback(
    (ops: CopilotOperation[]) => {
      commitSnapshot(
        (prev) => {
          const next = applyAllCopilotOperations(
            {
              data: prev.data,
              designConfig: prev.designConfig,
              accentColor: prev.accentColor,
            },
            ops
          );
          return {
            ...prev,
            data: next.data,
            designConfig: next.designConfig,
            accentColor: next.accentColor,
          };
        },
        { forceNewEntry: true }
      );
    },
    [commitSnapshot]
  );

  const runXrayScan = useCallback(async () => {
    setXrayLoading(true);
    setXrayError(null);
    const snapshotKey = currentRenderKey;
    try {
      // Lazy-load pdfjs-dist ONLY on user action (kept out of initial bundle)
      const { runBrowserAtsXray } = await import("@/lib/ats-xray-client");
      const report = await runBrowserAtsXray({
        data,
        templateId,
        accentColor,
        designConfig,
      });
      setXrayReport(report);
      setXrayScanKey(snapshotKey);
      setMeasuredPdfPages({
        renderKey: snapshotKey,
        pageCount: report.pageCount,
      });
    } catch {
      setXrayError(
        "Could not extract text from the generated PDF. Verify your content and click Retry."
      );
    } finally {
      setXrayLoading(false);
    }
  }, [accentColor, currentRenderKey, data, designConfig, templateId]);

  const liveKeywords = useMemo(
    () => analyzeLiveKeywords(data, jobDescription, atsFeedback),
    [data, jobDescription, atsFeedback]
  );

  const heuristicEstimatedPages = useMemo(
    () => estimateResumePageCount(data, designConfig, templateId),
    [data, designConfig, templateId]
  );

  const isPdfPageCountVerified = Boolean(
    measuredPdfPages && measuredPdfPages.renderKey === currentRenderKey
  );
  const displayedPageCount = isPdfPageCountVerified
    ? measuredPdfPages!.pageCount
    : (htmlEstimatedPages ?? heuristicEstimatedPages);

  const handleApplyFitChanges = useCallback(
    (changes: { data?: ResumeData; designConfig: ResumeDesignConfig }) => {
      commitSnapshot(
        (prev) => ({
          ...prev,
          data: changes.data ?? prev.data,
          designConfig: {
            ...changes.designConfig,
            accentColor: prev.accentColor,
          },
        }),
        { forceNewEntry: true }
      );
    },
    [commitSnapshot]
  );

  const handleMeasuredPdfPages = useCallback(
    (
      pageCount: number,
      snapshot?: { data?: ResumeData; designConfig?: ResumeDesignConfig }
    ) => {
      const nextDesign = snapshot?.designConfig
        ? { ...snapshot.designConfig, accentColor }
        : designConfig;
      const nextData = snapshot?.data ?? data;
      const key = JSON.stringify({
        templateId,
        accentColor,
        designConfig: nextDesign,
        data: nextData,
      });
      setMeasuredPdfPages({ renderKey: key, pageCount });
    },
    [templateId, accentColor, designConfig, data]
  );

  // Global keyboard shortcuts: Ctrl/Cmd+K (Command Palette), Ctrl/Cmd+Z (Undo), Ctrl/Cmd+Shift+Z / Ctrl+Y (Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey || document.querySelector('[role="dialog"]')) return;

      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-native-undo="true"]')) return;

      if (key === "z" && !e.shiftKey) {
        if (!canUndo) return;
        e.preventDefault();
        handleUndo();
      } else if ((key === "z" && e.shiftKey) || (key === "y" && !e.shiftKey)) {
        if (!canRedo) return;
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canUndo, canRedo, handleUndo, handleRedo]);

  // Hydrate guest draft from Zustand store exactly once
  const hasHydratedGuestRef = useRef(false);
  useEffect(() => {
    if (mode !== "guest" || hasHydratedGuestRef.current) return;

    const applySnapshot = () => {
      if (hasHydratedGuestRef.current) return;
      const snap = useGuestResumeStore.getState();
      hasHydratedGuestRef.current = true;
      setHistory(
        resetHistory({
          jobDescription: snap.jobDescription || "",
          title: snap.targetRole
            ? `${snap.targetRole} — Local Draft`
            : initialTitle,
          templateId: snap.templateId,
          accentColor: snap.accentColor,
          designConfig: normalizeResumeDesign(
            snap.designConfig,
            snap.accentColor
          ),
          data: snap.resumeData,
        })
      );

      setIsHydrated(true);
    };

    if (guestStoreHydrated) {
      applySnapshot();
      return;
    }

    const unsub = useGuestResumeStore.persist.onFinishHydration(() => {
      applySnapshot();
    });
    const fallbackTimer = setTimeout(applySnapshot, 300);

    return () => {
      unsub();
      clearTimeout(fallbackTimer);
    };
  }, [mode, guestStoreHydrated, initialTitle]);

  const persistGuestDraft = useCallback(() => {
    if (mode !== "guest") return;
    try {
      const store = useGuestResumeStore.getState();
      store.setTemplateId(templateId);
      store.setAccentColor(accentColor);
      store.setDesignConfig(designConfig);
      store.setJobDescription(jobDescription);
      store.setResumeData(data);
      setSaveStatus("local");
    } catch {
      setSaveStatus("error");
      toast.error("Local save failed", {
        description:
          "Browser storage may be full or restricted. Click Retry to save locally.",
      });
    }
  }, [mode, templateId, accentColor, designConfig, jobDescription, data]);

  // Persist guest edits back to localStorage with 300ms debounce
  const isFirstGuestPersistRef = useRef(true);
  useEffect(() => {
    if (mode !== "guest" || !isHydrated) return;

    if (isFirstGuestPersistRef.current) {
      isFirstGuestPersistRef.current = false;
      return;
    }

    const savingTimer = setTimeout(() => {
      setSaveStatus("saving");
    }, 0);
    const timer = setTimeout(() => {
      persistGuestDraft();
    }, 300);

    return () => {
      clearTimeout(savingTimer);
      clearTimeout(timer);
    };
  }, [mode, isHydrated, persistGuestDraft]);

  const revisionRef = useRef(initialUpdatedAt ?? "");
  const savingRef = useRef(false);
  const committedRef = useRef<ResumeSnapshot | null>(null);
  const persistCloudDraftRef = useRef<() => Promise<void>>(async () => {});

  const persistCloudDraft = useCallback(async () => {
    if (mode !== "cloud" || !resumeId || savingRef.current) return;
    savingRef.current = true;
    setSaveStatus("saving");
    try {
      const res = await updateResumeAction(
        resumeId,
        {
          title,
          templateId,
          themeConfig: {
            ...designConfig,
            accentColor,
          },
          jobDescription,
          atsScore,
          atsFeedback,
          content: data,
        },
        revisionRef.current
      );

      if (res.ok) {
        revisionRef.current = res.updatedAt;
        setSavedRevision({
          snapshot: history.present,
          updatedAt: res.updatedAt,
        });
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
    } finally {
      savingRef.current = false;
      // Changes made during a slow request must follow its new revision.
      if (persistCloudDraftRef.current !== persistCloudDraft)
        void persistCloudDraftRef.current();
    }
  }, [
    mode,
    resumeId,
    title,
    templateId,
    accentColor,
    designConfig,
    jobDescription,
    atsScore,
    atsFeedback,
    data,
    history.present,
  ]);

  useEffect(() => {
    persistCloudDraftRef.current = persistCloudDraft;
  }, [persistCloudDraft]);

  // Debounced auto-save (800ms) to Supabase in Cloud Mode
  const isFirstCloudRender = useRef(true);
  useEffect(() => {
    if (mode !== "cloud" || !resumeId || !isHydrated) return;

    if (committedRef.current === history.present) {
      committedRef.current = null;
      return;
    }
    if (isFirstCloudRender.current) {
      isFirstCloudRender.current = false;
      return;
    }

    setSaveStatus("saving");
    const timer = setTimeout(() => {
      void persistCloudDraft();
    }, 800);

    return () => clearTimeout(timer);
  }, [mode, resumeId, isHydrated, persistCloudDraft, history.present]);

  const activeTemplate = getTemplateFromRegistry(templateId);

  const handleAddKeywordSkill = (keyword: string) => {
    const exists = data.skills.some((group) =>
      group.items.some((s) => s.toLowerCase() === keyword.toLowerCase())
    );
    if (!exists) {
      if (data.skills.length === 0) {
        setData(
          {
            ...data,
            skills: [
              {
                id: `sk-${Date.now()}`,
                category: "Added from JD",
                items: [keyword],
              },
            ],
          },
          { forceNewEntry: true }
        );
      } else {
        setData(
          {
            ...data,
            skills: data.skills.map((group, idx) =>
              idx === 0 ? { ...group, items: [...group.items, keyword] } : group
            ),
          },
          { forceNewEntry: true }
        );
      }
    }
  };

  const handleApplyBulletRewrite = (
    target: FixBulletTarget | null,
    newText: string
  ) => {
    if (!target) {
      if (data.experience.length === 0) return;
      setData(
        {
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
        },
        { forceNewEntry: true }
      );
      return;
    }

    if (target.section === "experience") {
      setData(
        {
          ...data,
          experience: data.experience.map((exp) =>
            exp.id === target.itemId
              ? {
                  ...exp,
                  bullets: exp.bullets.map((b, i) =>
                    i === target.bulletIndex ? newText : b
                  ),
                }
              : exp
          ),
        },
        { forceNewEntry: true }
      );
      return;
    }

    setData(
      {
        ...data,
        projects: data.projects.map((proj) =>
          proj.id === target.itemId
            ? {
                ...proj,
                bullets: proj.bullets.map((b, i) =>
                  i === target.bulletIndex ? newText : b
                ),
              }
            : proj
        ),
      },
      { forceNewEntry: true }
    );
  };

  const handleFixBulletFromPreview = useCallback((target: FixBulletTarget) => {
    setSelectedBulletTarget(target);
    setFixRequestNonce((n) => n + 1);
    setActiveTab("jd-match");
    setMobilePanel("ai-match");
    toast.info(`Loaded bullet #${target.bulletIndex + 1} into AI rewriter`, {
      description: target.roleOrProject,
    });
  }, []);

  const handleAtsResult = (result: AtsAnalysisResult) => {
    setReview({ data, jobDescription, score: result.score, feedback: result });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink lg:flex-row">
      {/* Left Narrow Sidebar (~224px) */}
      <aside className="hidden w-56 shrink-0 flex-col justify-between border-r border-hairline bg-sidebar print:hidden lg:flex">
        <div>
          <div className="flex h-16 items-center border-b border-hairline px-5">
            <Link href="/" className="flex items-center gap-2.5">
              <ResumixLogoMark />
              <span className="font-display text-lg font-semibold tracking-tight text-ink">
                Resumix
              </span>
            </Link>
          </div>

          <nav aria-label="Resume sections" className="space-y-1 px-3 py-3">
            {EDITOR_SECTIONS.map((sec) => {
              const Icon = SECTION_ICONS[sec.id];
              const isActive = activeTab === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveTab(sec.id)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-accent-tint font-semibold text-accent-ink"
                      : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
            <div className="my-2 border-t border-hairline pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("design")}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  activeTab === "design"
                    ? "bg-accent-tint font-semibold text-accent-ink"
                    : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                )}
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>Design &amp; layout</span>
              </button>
            </div>
          </nav>
        </div>

        <div className="space-y-2 border-t border-hairline p-3.5">
          <Button
            type="button"
            variant="outline"
            onClick={openCopilot}
            className="w-full justify-center"
          >
            <Bot className="h-3.5 w-3.5 text-accent-ink" aria-hidden="true" />
            Resumix Copilot
          </Button>
          <Button
            variant={activeTab === "jd-match" ? "accent" : "outline"}
            onClick={() => setActiveTab("jd-match")}
            className="w-full justify-center"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Job Description Match
          </Button>
        </div>
      </aside>

      {/* Main Studio Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Editor Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2 py-2 lg:h-16 lg:flex-nowrap border-b border-hairline bg-canvas/95 px-3 backdrop-blur-md print:hidden sm:gap-3 sm:px-6">
          <div className="flex min-w-0 basis-full items-center gap-2 lg:flex-1 sm:gap-2.5">
            <Button asChild variant="outline" size="sm" className="shrink-0">
              <Link href={mode === "cloud" ? "/dashboard" : "/templates"}>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {mode === "cloud" ? "Hub" : "Templates"}
              </Link>
            </Button>

            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Document Name"
              className="h-10 min-w-0 flex-1 border-transparent bg-transparent px-2 text-base lg:text-sm font-semibold text-ink hover:border-hairline focus-visible:border-accent-ink focus-visible:bg-surface sm:max-w-[230px]"
            />
            <span
              className="hidden text-ink-muted sm:inline"
              aria-hidden="true"
            >
              /
            </span>
            <span className="hidden text-xs font-medium text-ink-muted sm:inline">
              Resume editor
            </span>

            {/* Auto-Save Status Pill (visible on all viewports, accessible live region) */}
            <span
              role="status"
              aria-live="polite"
              data-testid="autosave-status"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-xs)] border border-hairline bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-muted sm:px-2.5 sm:text-xs"
            >
              {saveStatus === "saving" ? (
                <>
                  <Loader2
                    className="h-3 w-3 animate-spin text-accent-ink"
                    aria-hidden="true"
                  />
                  <span>Saving...</span>
                </>
              ) : saveStatus === "saved" ? (
                <>
                  <Check className="h-3 w-3 text-signal" aria-hidden="true" />
                  <span>Saved</span>
                </>
              ) : saveStatus === "error" ? (
                <>
                  <span className="text-danger">Save failed</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (mode === "cloud") {
                        void persistCloudDraft();
                      } else {
                        persistGuestDraft();
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-0.5 rounded-[var(--radius-xs)] bg-danger-tint px-1.5 py-0.5 text-[11px] font-semibold text-danger hover:bg-danger/15"
                  >
                    <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                    Retry
                  </button>
                </>
              ) : (
                <>
                  <Check className="h-3 w-3 text-signal" aria-hidden="true" />
                  <span className="hidden sm:inline">Saved locally</span>
                  <span className="sm:hidden">Saved</span>
                </>
              )}
            </span>
          </div>

          <div className="flex w-full flex-wrap items-center justify-between gap-1.5 lg:w-auto sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              title="Open Resumix Copilot"
              onClick={openCopilot}
              className="h-8 gap-1.5 px-2 text-xs text-ink hover:border-accent-ink/40 hover:text-accent-ink"
            >
              <Bot className="h-3.5 w-3.5 text-accent-ink" aria-hidden="true" />
              <span className="sr-only md:not-sr-only">Copilot</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              title="Open command palette (Ctrl+K)"
              onClick={() => setCommandPaletteOpen(true)}
              className="h-8 gap-1.5 px-2 text-xs text-ink-muted hover:text-ink"
            >
              <Command className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only md:not-sr-only">Commands</span>
              <kbd
                aria-hidden="true"
                className="hidden rounded-[var(--radius-xs)] border border-hairline bg-canvas px-1 font-mono text-[10px] sm:inline"
              >
                ⌘K
              </kbd>
            </Button>

            {/* Undo / Redo History Controls */}
            <div
              className="inline-flex items-center gap-1 rounded-md border border-hairline bg-surface p-0.5"
              role="group"
              aria-label="Edit history"
            >
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                aria-label="Undo (Ctrl+Z)"
                title={
                  canUndo
                    ? `Undo (${history.past.length} step${history.past.length === 1 ? "" : "s"}) — Ctrl+Z`
                    : "Nothing to undo"
                }
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!canRedo}
                aria-label="Redo (Ctrl+Shift+Z)"
                title={
                  canRedo
                    ? `Redo (${history.future.length} step${history.future.length === 1 ? "" : "s"}) — Ctrl+Shift+Z`
                    : "Nothing to redo"
                }
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <ThemeToggle />
            {mode === "guest" ? (
              <GuestActionGate>
                <Button variant="accent" size="sm">
                  <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Save to Cloud</span>
                  <span className="sm:hidden">Save</span>
                </Button>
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

        {/* Mobile < lg Tab Switcher */}
        <div className="sticky top-0 z-20 grid grid-cols-3 gap-1 border-b border-hairline bg-surface px-2 py-1 print:hidden lg:hidden">
          {(
            [
              ["editor", "Editor"],
              ["ai-match", "AI Match"],
              ["preview", "Live Preview"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              aria-pressed={mobilePanel === id}
              type="button"
              onClick={() => {
                setMobilePanel(id);
                window.scrollTo({ top: 0 });
                if (id === "ai-match") setActiveTab("jd-match");
                if (id === "editor" && activeTab === "jd-match")
                  setActiveTab("profile");
              }}
              className={cn(
                "min-h-11 cursor-pointer rounded-md px-1 py-1.5 text-xs font-semibold transition-colors",
                mobilePanel === id
                  ? "bg-primary text-primary-foreground"
                  : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Center Form / AI Panel + Right Live A4 Canvas */}
        <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
          {/* Center Panel */}
          <div
            className={cn(
              "min-w-0 overflow-y-auto border-r border-hairline p-3 print:hidden max-lg:[&_input]:text-base max-lg:[&_textarea]:text-base sm:p-6 lg:col-span-6",
              mobilePanel === "preview" && "hidden lg:block"
            )}
          >
            {mode === "cloud" && resumeId && (
              <ResumeIntelligence
                resumeId={resumeId}
                updatedAt={savedRevision.updatedAt}
                current={history.present}
                saved={
                  saveStatus === "saved" &&
                  savedRevision.snapshot === history.present
                }
                onNeedJob={() => {
                  setActiveTab("jd-match");
                  setMobilePanel("ai-match");
                  toast.info("Paste a job description to start tailoring.");
                  requestAnimationFrame(() =>
                    document.getElementById("editor-jd-input")?.focus()
                  );
                }}
                onCommit={(next, updatedAt) => {
                  const feedback = rulesReport(next.data, next.jobDescription);
                  revisionRef.current = updatedAt;
                  committedRef.current = next;
                  commitSnapshot(() => next, { forceNewEntry: true });
                  setSavedRevision({ snapshot: next, updatedAt });
                  setReview({
                    data: next.data,
                    jobDescription: next.jobDescription,
                    score: feedback.score,
                    feedback,
                  });
                }}
              />
            )}
            {/* Mobile Section Pills */}
            {mobilePanel === "editor" && (
              <div className="mb-4 flex flex-wrap gap-1.5 lg:hidden">
                {EDITOR_SECTIONS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveTab(sec.id)}
                    className={cn(
                      "min-h-10 cursor-pointer rounded-md border px-3 py-1 text-xs font-semibold transition-colors",
                      activeTab === sec.id
                        ? "border-accent-ink bg-accent-tint text-accent-ink"
                        : "border-hairline bg-surface text-ink-muted hover:text-ink"
                    )}
                  >
                    {sec.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setActiveTab("design")}
                  className={cn(
                    "min-h-10 cursor-pointer rounded-md border px-3 py-1 text-xs font-semibold transition-colors",
                    activeTab === "design"
                      ? "border-accent-ink bg-accent-tint text-accent-ink"
                      : "border-hairline bg-surface text-ink-muted hover:text-ink"
                  )}
                >
                  Design
                </button>
              </div>
            )}

            {activeTab === "jd-match" ? (
              <JobDescriptionMatchPanel
                mode={mode}
                data={data}
                jobDescription={jobDescription}
                atsFeedback={atsFeedback}
                selectedBulletTarget={selectedBulletTarget}
                fixRequestNonce={fixRequestNonce}
                onClearSelectedBullet={() => setSelectedBulletTarget(null)}
                onJobDescriptionChange={setJobDescription}
                onAtsResult={handleAtsResult}
                onAddKeywordSkill={handleAddKeywordSkill}
                onApplyBulletRewrite={handleApplyBulletRewrite}
              />
            ) : activeTab === "design" ? (
              <DesignControlsPanel
                designConfig={designConfig}
                sectionOrder={data.sectionOrder}
                accentColor={accentColor}
                templateDefaultAccent={activeTemplate.defaultAccentColor}
                onChangeDesign={setDesignConfig}
                onReorderSections={(nextOrder) =>
                  setData((prev) => ({ ...prev, sectionOrder: nextOrder }), {
                    forceNewEntry: true,
                  })
                }
                onChangeAccent={setAccentColor}
                onResetAll={() =>
                  commitSnapshot(
                    (prev) => ({
                      ...prev,
                      accentColor: activeTemplate.defaultAccentColor,
                      designConfig: {
                        ...DEFAULT_RESUME_DESIGN,
                        accentColor: activeTemplate.defaultAccentColor,
                      },
                    }),
                    { forceNewEntry: true }
                  )
                }
              />
            ) : (
              <SectionForms
                mode={mode}
                activeSection={activeTab}
                data={data}
                targetRole={initialTargetRole}
                jobDescription={jobDescription}
                onChange={setData}
                onJumpToJdMatch={() => {
                  setActiveTab("jd-match");
                  setMobilePanel("ai-match");
                }}
              />
            )}
            {mode === "cloud" &&
              (activeTab === "skills" ||
                activeTab === "summary" ||
                activeTab === "experience" ||
                activeTab === "projects") && (
                <AiFeedback
                  key={activeTab}
                  area={
                    activeTab === "skills"
                      ? "Skills"
                      : activeTab === "summary"
                        ? "Summary"
                        : "Bullet rewrite"
                  }
                />
              )}
          </div>

          {/* Right Panel: Live A4 Canvas & Floating Controls */}
          <div
            className={cn(
              "min-w-0 overflow-y-auto bg-surface-subtle/50 p-2 sm:p-6 lg:col-span-6",
              mobilePanel !== "preview" && "hidden lg:block"
            )}
          >
            {/* Floating Control Bar (Level 3) */}
            <div className="mx-auto mb-5 flex max-w-[560px] flex-wrap items-center justify-between gap-2.5 rounded-lg border border-hairline bg-surface px-3 py-2 shadow-e3 print:hidden">
              <ScoreRing score={atsScore} size="sm" />

              <div className="flex flex-wrap items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                      <span>{activeTemplate.name}</span>
                      <ChevronDown
                        className="h-3.5 w-3.5 text-ink-muted"
                        aria-hidden="true"
                      />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    className="w-72 rounded-lg border-hairline bg-surface p-3 shadow-e3"
                  >
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-ink">
                        Switch template ({TEMPLATE_REGISTRY.length})
                      </p>
                      <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
                        {TEMPLATE_REGISTRY.map((tpl) => {
                          const isCurrent = tpl.id === activeTemplate.id;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => {
                                setTemplateAndAccent(
                                  tpl.id,
                                  tpl.defaultAccentColor
                                );
                              }}
                              className={cn(
                                "flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition-colors",
                                isCurrent
                                  ? "bg-accent-tint font-semibold text-accent-ink"
                                  : "text-ink hover:bg-surface-subtle"
                              )}
                            >
                              <span>{tpl.name}</span>
                              {isCurrent && (
                                <Check
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="border-t border-hairline pt-2.5">
                        <p className="mb-2 text-xs font-medium text-ink-muted">
                          Accent ink
                        </p>
                        <div className="flex items-center gap-2">
                          {GALLERY_ACCENT_SWATCHES.map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={`Set accent ${sw.label}`}
                              onClick={() => setAccentColor(sw.hex)}
                              className={cn(
                                "h-6 w-6 cursor-pointer rounded-full border border-hairline transition-transform hover:scale-110",
                                accentColor === sw.hex &&
                                  "ring-2 ring-accent-ink ring-offset-2 ring-offset-surface"
                              )}
                              style={{ backgroundColor: sw.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>

                <Button
                  type="button"
                  variant={showKeywordHighlights ? "accent" : "outline"}
                  size="sm"
                  aria-pressed={showKeywordHighlights}
                  onClick={() => setShowKeywordHighlights((v) => !v)}
                  title="Highlight matched vs missing JD keywords in the preview"
                >
                  <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Keywords</span>
                </Button>

                <DownloadPdfButton
                  data={data}
                  templateId={templateId}
                  accentColor={accentColor}
                  designConfig={designConfig}
                />
              </div>
            </div>

            {/* Live Keyword Highlight Legend & Missing Keyword Shortcuts */}
            {showKeywordHighlights && (
              <div
                aria-label="Live keyword highlights legend"
                className="mx-auto mb-4 max-w-[560px] space-y-2.5 rounded-lg border border-hairline bg-surface p-3.5 text-xs shadow-e1 print:hidden"
              >
                {!liveKeywords.hasJobDescription ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-ink-muted">
                      Paste a target job description to highlight matched &amp;
                      missing keywords live.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setActiveTab("jd-match");
                        setMobilePanel("ai-match");
                      }}
                    >
                      Add job description
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">
                        Live keyword overlay ({liveKeywords.matched.length}{" "}
                        matched · {liveKeywords.missing.length} missing)
                      </span>
                      <span className="text-[11px] text-ink-muted">
                        Click &ldquo;Fix this&rdquo; on any bullet to rewrite it
                      </span>
                    </div>

                    {liveKeywords.matched.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-signal">
                          Matched:
                        </span>
                        {liveKeywords.matched.map((kw) => (
                          <span
                            key={kw}
                            className="rounded-[var(--radius-xs)] border border-signal/30 bg-signal-tint px-1.5 py-0.5 text-[11px] font-medium text-signal"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}

                    {liveKeywords.missing.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-warn">
                          Missing:
                        </span>
                        {liveKeywords.missing.map((kw) => (
                          <button
                            key={kw}
                            type="button"
                            onClick={() => {
                              handleAddKeywordSkill(kw);
                              toast.success(`Added "${kw}" to Skills`);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[var(--radius-xs)] border border-warn/35 bg-warn-tint px-1.5 py-0.5 text-[11px] font-medium text-warn transition-colors hover:bg-warn/20"
                            title={`Add ${kw} to Skills`}
                          >
                            <span>{kw}</span>
                            <Plus className="h-2.5 w-2.5" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Preview View Mode Segmented Switch + Live Page Indicator + Fit to 1 Page */}
            <div className="mx-auto mb-4 flex max-w-[560px] flex-wrap items-center justify-between gap-2 print:hidden">
              <div
                role="tablist"
                aria-label="Preview inspection mode"
                className="inline-flex w-full rounded-lg border border-hairline bg-surface p-1 shadow-e0 sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewViewMode === "human"}
                  onClick={() => setPreviewViewMode("human")}
                  className={cn(
                    "min-h-11 flex-1 cursor-pointer rounded-md px-2 py-1.5 text-xs font-semibold transition-colors sm:flex-initial",
                    previewViewMode === "human"
                      ? "bg-primary text-primary-foreground shadow-e0"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  What a person sees
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewViewMode === "xray"}
                  onClick={() => {
                    setPreviewViewMode("xray");
                    if (!xrayReport || xrayScanKey !== currentRenderKey) {
                      void runXrayScan();
                    }
                  }}
                  className={cn(
                    "min-h-11 flex-1 cursor-pointer rounded-md px-2 py-1.5 text-xs font-semibold transition-colors sm:flex-initial",
                    previewViewMode === "xray"
                      ? "bg-accent-ink text-white shadow-e0 dark:text-canvas"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  What a text extractor reads
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewViewMode === "pdf"}
                  onClick={() => setPreviewViewMode("pdf")}
                  className="min-h-11 flex-1 cursor-pointer rounded-md px-2 text-xs font-semibold text-ink-muted aria-selected:bg-primary aria-selected:text-primary-foreground sm:flex-initial"
                >
                  PDF preview
                </button>
              </div>

              <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
                <span
                  data-testid="page-count-indicator"
                  role="status"
                  aria-live="polite"
                  title={
                    isPdfPageCountVerified
                      ? "Verified against the real exported vector PDF"
                      : "Quick HTML height estimate — click Fit to 1 page to verify real PDF pages"
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold",
                    displayedPageCount <= 1
                      ? "border-signal/30 bg-signal-tint/60 text-signal"
                      : "border-warn/40 bg-warn-tint/60 text-warn"
                  )}
                >
                  <span className="font-mono">
                    {displayedPageCount}{" "}
                    {displayedPageCount === 1 ? "page" : "pages"}
                  </span>
                  <span className="text-[10px] font-medium">
                    {isPdfPageCountVerified ? "· PDF" : "· Est."}
                  </span>
                </span>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="fit-to-one-page-btn"
                  onClick={() => setFitDialogOpen(true)}
                  className="h-8 gap-1.5 text-xs"
                >
                  <Minimize2
                    className="h-3.5 w-3.5 text-accent-ink"
                    aria-hidden="true"
                  />
                  <span>Fit to 1 page</span>
                </Button>
              </div>
            </div>

            {previewViewMode === "pdf" ? (
              <PdfPreview
                key={currentRenderKey}
                data={data}
                templateId={templateId}
                accentColor={accentColor}
                designConfig={designConfig}
                onPageCount={handleMeasuredPdfPages}
              />
            ) : previewViewMode === "xray" ? (
              <AtsXrayPreviewPanel
                report={xrayReport}
                loading={xrayLoading}
                error={xrayError}
                isStale={Boolean(
                  xrayReport && xrayScanKey !== currentRenderKey
                )}
                onRescan={() => void runXrayScan()}
                onJumpToTab={(tab) => {
                  setActiveTab(tab);
                  setMobilePanel(tab === "jd-match" ? "ai-match" : "editor");
                }}
              />
            ) : (
              /* Sacred White A4 Preview */
              <div className="a4-paper-sheet mx-auto max-w-[560px] overflow-hidden rounded-sm border border-hairline shadow-e4 print:max-w-none print:border-0 print:shadow-none">
                <ScaledTemplatePreview
                  templateId={templateId}
                  data={data}
                  accentColor={accentColor}
                  designConfig={designConfig}
                  highlightOverlay={
                    showKeywordHighlights
                      ? {
                          enabled: true,
                          matchedKeywords: liveKeywords.matched,
                          onFixBullet: handleFixBulletFromPreview,
                        }
                      : undefined
                  }
                  initialScale={0.68}
                  onEstimatedPagesChange={setHtmlEstimatedPages}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Ctrl/Cmd+K Command Palette (lazy-loaded on first open) */}
      {commandPaletteOpen && (
        <CommandPalette
          open={commandPaletteOpen}
          onOpenChange={setCommandPaletteOpen}
          activeTemplateId={activeTemplate.id}
          activeTab={activeTab}
          canUndo={canUndo}
          canRedo={canRedo}
          showKeywordHighlights={showKeywordHighlights}
          onJumpToTab={(tab) => {
            setActiveTab(tab);
            setMobilePanel(tab === "jd-match" ? "ai-match" : "editor");
          }}
          onSelectTemplate={(tplId, defaultAccent) => {
            setTemplateAndAccent(tplId, defaultAccent);
            const tpl = getTemplateFromRegistry(tplId);
            toast.success(`Switched to ${tpl.name}`);
          }}
          onExportPdf={async () => {
            const savedName = await downloadResumePdf({
              data,
              templateId,
              accentColor,
              designConfig,
            });
            toast.success("ATS-ready vector PDF downloaded", {
              description: savedName,
            });
          }}
          onRunAtsCheck={() => {
            setActiveTab("jd-match");
            setMobilePanel("ai-match");
          }}
          onOpenCopilot={openCopilot}
          onFitToOnePage={() => setFitDialogOpen(true)}
          onToggleKeywordHighlights={() => setShowKeywordHighlights((v) => !v)}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onOpenDashboard={() => router.push("/dashboard")}
        />
      )}

      {/* Fit to One Page Real PDF Dialog (lazy-loaded on open) */}
      {fitDialogOpen && (
        <FitToOnePageDialog
          open={fitDialogOpen}
          onOpenChange={setFitDialogOpen}
          data={data}
          templateId={templateId}
          accentColor={accentColor}
          designConfig={designConfig}
          jobDescription={jobDescription}
          onApplyFitChanges={handleApplyFitChanges}
          onMeasuredPdfPages={handleMeasuredPdfPages}
          onUndo={handleUndo}
          onJumpToDesign={() => {
            setActiveTab("design");
            setMobilePanel("editor");
          }}
        />
      )}

      {/* Resumix Copilot Side Panel (lazy-loaded on first open, keeps conversation once opened) */}
      {copilotEverOpened && (
        <CopilotPanel
          open={copilotOpen}
          onOpenChange={setCopilotOpen}
          mode={mode}
          data={data}
          designConfig={designConfig}
          accentColor={accentColor}
          jobDescription={jobDescription}
          currentFingerprint={currentFingerprint}
          onApplyOperation={handleApplyCopilotOp}
          onApplyAllOperations={handleApplyAllCopilotOps}
        />
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { DocumentViewport, useDocumentView } from "@/components/pdf/DocumentViewport";
import { KeywordLegend } from "./KeywordLegend";
import { createId } from "./sections/helpers";
import { EditorSplit } from "./EditorSplit";
import { EditorHeader } from "./EditorHeader";
import { PreviewTools } from "./PreviewTools";
import { AppSidebar, SectionPicker } from "@/components/shared/AppSidebar";
import { SegmentPicker } from "@/components/ui/segment-picker";

import { toast } from "sonner";
import { cn } from "cn";
import type { AtsAnalysisResult } from "@/actions/ai";
import { rulesReport, type ResumeSnapshot } from "@/lib/tailoring";
import { updateResumeAction } from "@/actions/resume";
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
import { analyzeLiveKeywords, type FixBulletTarget } from "@/lib/keyword-highlight";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import {
  DEFAULT_RESUME_DESIGN,
  normalizeResumeDesign,
  type ResumeData,
  type ResumeDesignConfig,
} from "@/types/resume";
import { getTemplateFromRegistry } from "@/components/templates/registry";
import { ScaledTemplatePreview } from "@/components/templates/ScaledTemplatePreview";
import { Button } from "@/components/ui/button";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { downloadResumePdf } from "@/components/pdf/generateResumePdf";
import { Skeleton } from "@/components/ui/skeleton";
import type { AtsXrayReport } from "@/lib/ats-xray-analyzer";
import { estimateResumePageCount } from "@/lib/fit-to-one-page";
import {
  applyAllCopilotOperations,
  applyCopilotOperation,
  computeResumeFingerprint,
  type CopilotOperation,
} from "@/lib/copilot-ops";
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
  loading: () => <PanelLoadingFallback />,
});

const SectionForms = dynamic(
  () => import("@/components/editor/SectionForms").then((mod) => mod.SectionForms),
  { loading: () => <PanelLoadingFallback /> }
);

const DesignControlsPanel = dynamic(
  () =>
    import("@/components/editor/DesignControlsPanel").then((mod) => mod.DesignControlsPanel),
  { loading: () => <PanelLoadingFallback /> }
);

const AtsXrayPreviewPanel = dynamic(
  () =>
    import("@/components/editor/AtsXrayPreviewPanel").then((mod) => mod.AtsXrayPreviewPanel),
  { ssr: false, loading: () => <PanelLoadingFallback /> }
);

const CommandPalette = dynamic(
  () => import("@/components/editor/CommandPalette").then((mod) => mod.CommandPalette),
  { ssr: false }
);

const CopilotPanel = dynamic(
  () => import("@/components/editor/CopilotPanel").then((mod) => mod.CopilotPanel),
  { ssr: false }
);

const FitToOnePageDialog = dynamic(
  () => import("@/components/editor/FitToOnePageDialog").then((mod) => mod.FitToOnePageDialog),
  { ssr: false }
);

const taskClass =
  "col-start-1 row-start-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 lg:col-start-2 lg:py-8 xl:px-9 print:hidden";

const ResumeIntelligence = dynamic(
  () => import("./ResumeIntelligence").then((m) => m.ResumeIntelligence),
  { ssr: false, loading: () => <PanelLoadingFallback /> }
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
  const guestStoreHydrated = useGuestResumeStore((s) => s.isHydrated);

  const [isHydrated, setIsHydrated] = useState(mode === "cloud");
  const [history, setHistory] = useState<HistoryState<ResumeSnapshot>>(() =>
    createHistoryState({
      jobDescription: initialJobDescription,
      title: initialTitle,
      templateId: initialTemplateId,
      accentColor: initialAccentColor,
      designConfig: normalizeResumeDesign(initialDesignConfig, initialAccentColor),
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
    (nextTitle: string) => commitSnapshot((prev) => ({ ...prev, title: nextTitle })),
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
  const applicable = review.data === data && review.jobDescription === jobDescription;
  const atsFeedback = applicable ? review.feedback : null;
  const atsScore = applicable ? review.score : null;
  const [editTab, setEditTab] = useState<Exclude<EditorTabMode, "jd-match">>("profile");
  const [matching, setMatching] = useState(true);
  const activeTab = matching ? "jd-match" : editTab;
  const [saveError, setSaveError] = useState("");
  const [mobilePanel, setMobilePanel] = useState<"editor" | "ai-match" | "preview">("ai-match");
  const [expanded, setExpanded] = useState(false);
  const navigate = useCallback((tab: EditorTabMode) => {
    setExpanded(false);
    if (tab !== "jd-match") setEditTab(tab);
    setMatching(tab === "jd-match");
    setMobilePanel(tab === "jd-match" ? "ai-match" : "editor");
  }, []);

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
  const [htmlEstimatedPages, setHtmlEstimatedPages] = useState<number | null>(null);
  const [measuredPdfPages, setMeasuredPdfPages] = useState<{
    renderKey: string;
    pageCount: number;
  } | null>(null);
  const [previewViewMode, setPreviewViewMode] = useState<"human" | "xray" | "pdf">("human");
  const resumeView = useDocumentView();
  const pdfView = useDocumentView();
  const [xrayReport, setXrayReport] = useState<AtsXrayReport | null>(null);
  const [xrayLoading, setXrayLoading] = useState(false);
  const [xrayError, setXrayError] = useState<string | null>(null);
  const [xrayScanKey, setXrayScanKey] = useState<string>("");
  const [selectedBulletTarget, setSelectedBulletTarget] = useState<FixBulletTarget | null>(
    null
  );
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

  const scanRequest = useRef(0);
  const runXrayScan = useCallback(async () => {
    const request = ++scanRequest.current;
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
      if (request !== scanRequest.current) return;
      setXrayReport(report);
      setXrayScanKey(snapshotKey);
      setMeasuredPdfPages({
        renderKey: snapshotKey,
        pageCount: report.pageCount,
      });
    } catch {
      if (request === scanRequest.current)
        setXrayError("Couldn’t read the PDF text. Try again.");
    } finally {
      if (request === scanRequest.current) setXrayLoading(false);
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
      if (
        e.key === "Escape" &&
        !e.defaultPrevented &&
        !document.querySelector('[role="dialog"], [role="menu"]')
      ) {
        setExpanded(false);
      }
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
          title: snap.targetRole ? `${snap.targetRole} — Local Draft` : initialTitle,
          templateId: snap.templateId,
          accentColor: snap.accentColor,
          designConfig: normalizeResumeDesign(snap.designConfig, snap.accentColor),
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
        description: "Browser storage may be full or restricted. Click Retry to save locally.",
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
        setSaveError(res.error || "Save failed. Please retry.");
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
      setSaveError("Connection lost. Retry when you’re back online.");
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
    if (exists) return;
    const [first, ...rest] = data.skills;
    const group = first ?? { id: createId("sk"), category: "Skills", items: [] };
    setData(
      { ...data, skills: [{ ...group, items: [...group.items, keyword] }, ...rest] },
      { forceNewEntry: true }
    );
    toast.success(`Added "${keyword}" to Skills`);
  };

  const handleApplyBulletRewrite = (target: FixBulletTarget | null, newText: string) => {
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
                    exp.bullets.length > 0 ? [newText, ...exp.bullets.slice(1)] : [newText],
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
                  bullets: exp.bullets.map((b, i) => (i === target.bulletIndex ? newText : b)),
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
                bullets: proj.bullets.map((b, i) => (i === target.bulletIndex ? newText : b)),
              }
            : proj
        ),
      },
      { forceNewEntry: true }
    );
  };

  const handleFixBulletFromPreview = useCallback(
    (target: FixBulletTarget) => {
      setSelectedBulletTarget(target);
      setFixRequestNonce((n) => n + 1);
      navigate("jd-match");
      toast.info(`Loaded bullet #${target.bulletIndex + 1} into AI rewriter`, {
        description: target.roleOrProject,
      });
    },
    [navigate]
  );

  const handleAtsResult = (result: AtsAnalysisResult) => {
    setReview({ data, jobDescription, score: result.score, feedback: result });
  };

  const match = {
    mode,
    data,
    jobDescription,
    atsFeedback,
    selectedBulletTarget,
    fixRequestNonce,
    onClearSelectedBullet: () => setSelectedBulletTarget(null),
    onJobDescriptionChange: setJobDescription,
    onAtsResult: handleAtsResult,
    onAddKeywordSkill: handleAddKeywordSkill,
    onApplyBulletRewrite: handleApplyBulletRewrite,
  };

  return (
    <div
      className={cn(
        "studio flex h-dvh min-h-0 flex-col bg-surface print:h-auto",
        expanded && "max-lg:[&>header]:hidden"
      )}
    >
      <EditorHeader
        draft={history.present}
        local={mode === "guest"}
        status={saveStatus}
        error={saveError}
        onRename={setTitle}
        onRetry={() => (mode === "cloud" ? void persistCloudDraft() : persistGuestDraft())}
        undo={canUndo ? handleUndo : undefined}
        redo={canRedo ? handleRedo : undefined}
        copilot={openCopilot}
        commands={() => setCommandPaletteOpen(true)}
      />
      <div className={cn("px-3 pt-2 sm:px-5 lg:hidden print:hidden", expanded && "hidden")}>
        <SegmentPicker
          label="Editor panels"
          value={mobilePanel}
          onChange={(id) =>
            id === "preview"
              ? setMobilePanel(id)
              : navigate(id === "editor" ? editTab : "jd-match")
          }
          options={[
            { value: "editor", label: "Edit" },
            { value: "ai-match", label: "Job match" },
            { value: "preview", label: "Preview" },
          ]}
        />
      </div>
      <EditorSplit expanded={expanded}>
        <AppSidebar active={activeTab} onSelect={navigate} />
        <section
          aria-label="Edit resume"
          data-panel="edit"
          className={cn(
            taskClass,
            "@container",
            activeTab === "jd-match" ? "hidden" : mobilePanel === "preview" && "hidden lg:block"
          )}
        >
          <SectionPicker active={editTab} onSelect={navigate} />
          {editTab === "design" ? (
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
              activeSection={editTab}
              data={data}
              targetRole={initialTargetRole}
              jobDescription={jobDescription}
              onChange={setData}
            />
          )}
          {mode === "cloud" &&
            (editTab === "skills" ||
              editTab === "summary" ||
              editTab === "experience" ||
              editTab === "projects") && (
              <AiFeedback
                key={editTab}
                area={
                  editTab === "skills"
                    ? "Skills"
                    : editTab === "summary"
                      ? "Summary"
                      : "Bullet rewrite"
                }
              />
            )}
        </section>

        <section
          aria-label="Job match"
          data-panel="match"
          className={cn(
            taskClass,
            activeTab !== "jd-match" ? "hidden" : mobilePanel === "preview" && "hidden lg:block"
          )}
        >
          {mode === "cloud" && resumeId ? (
            <ResumeIntelligence
              resumeId={resumeId}
              updatedAt={savedRevision.updatedAt}
              current={history.present}
              saved={saveStatus === "saved" && savedRevision.snapshot === history.present}
              onNeedJob={() => {
                navigate("jd-match");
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
              match={match}
            />
          ) : (
            <JobDescriptionMatchPanel {...match} />
          )}
        </section>
        <section
          aria-label="Resume preview"
          data-panel="preview"
          className={cn(
            "col-start-1 row-start-1 min-h-0 min-w-0 bg-surface-subtle print:block",
            !expanded && "lg:col-start-3 lg:border-l lg:border-hairline",
            !expanded && mobilePanel !== "preview" && "hidden lg:block"
          )}
        >
          <PreviewTools
            template={activeTemplate}
            accentColor={accentColor}
            onTemplate={setTemplateAndAccent}
            onColour={setAccentColor}
            view={previewViewMode}
            onView={(view) => {
              setPreviewViewMode(view);
              if (view === "xray" && (!xrayReport || xrayScanKey !== currentRenderKey))
                void runXrayScan();
            }}
            highlights={showKeywordHighlights}
            onHighlight={() => setShowKeywordHighlights(!showKeywordHighlights)}
            expanded={expanded}
            onExpand={() => setExpanded(!expanded)}
            onFit={() => setFitDialogOpen(true)}
          >
            {previewViewMode === "pdf" ? (
              <PdfPreview
                key={currentRenderKey}
                view={pdfView}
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
                isStale={Boolean(xrayReport && xrayScanKey !== currentRenderKey)}
                onRescan={() => void runXrayScan()}
                onJumpToTab={navigate}
              />
            ) : (
              <DocumentViewport
                view={resumeView}
                info={
                  <Button
                    variant="ghost"
                    className="gap-1.5 px-2 text-xs text-ink-muted"
                    data-testid="page-count-indicator"
                    title="View exported PDF pages"
                    onClick={() => setPreviewViewMode("pdf")}
                  >
                    <FileText className="size-4 text-accent-ink" />
                    {displayedPageCount} {displayedPageCount === 1 ? "page" : "pages"} ·{" "}
                    {isPdfPageCountVerified ? "PDF" : "Estimate"}
                  </Button>
                }
                above={
                  showKeywordHighlights && (
                    <KeywordLegend
                      keywords={liveKeywords}
                      addSkill={handleAddKeywordSkill}
                      addJob={() => navigate("jd-match")}
                    />
                  )
                }
              >
                <div className="a4-paper-sheet">
                  <ScaledTemplatePreview
                    fullLength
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
              </DocumentViewport>
            )}
          </PreviewTools>
        </section>
      </EditorSplit>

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
          onJumpToTab={navigate}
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
            toast.success("PDF downloaded", {
              description: savedName,
            });
          }}
          onRunAtsCheck={() => {
            navigate("jd-match");
          }}
          onOpenCopilot={openCopilot}
          onFitToOnePage={() => setFitDialogOpen(true)}
          onToggleKeywordHighlights={() => {
            setPreviewViewMode("human");
            setMobilePanel("preview");
            setShowKeywordHighlights((v) => !v);
          }}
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
            navigate("design");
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

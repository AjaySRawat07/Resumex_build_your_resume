"use client";

import { useMemo, useEffect, useRef, useState } from "react";
import {
  Check,
  History,
  ScanLine,
  ChartNoAxesCombined,
  PencilLine,
  ChevronDown,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Target,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { analyzeAtsMatchAction, type AtsAnalysisResult } from "@/actions/ai";
import { streamAiText } from "@/lib/ai-stream-client";
import type { FixBulletTarget } from "@/lib/keyword-highlight";
import type { ResumeData } from "@/types/resume";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import { QuantifyItDialog } from "@/components/editor/QuantifyItDialog";
import { AiUsageMeter } from "@/components/shared/AiUsageMeter";
import { ScanProgress, ScoreBreakdown } from "@/components/shared/ScanProgress";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { ScoreDial } from "@/components/shared/ScoreDial";
import { Disclosure } from "@/components/ui/disclosure";
import { rulesReport } from "@/lib/tailoring";
import type { ReviewActions } from "./ResumeIntelligence";
import { WordDiffView } from "@/components/shared/WordDiffView";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export interface JobDescriptionMatchPanelProps {
  review?: ReviewActions;
  mode: "cloud" | "guest";
  data: ResumeData;
  jobDescription: string;
  atsFeedback: AtsAnalysisResult | null;
  selectedBulletTarget?: FixBulletTarget | null;
  fixRequestNonce?: number;
  onClearSelectedBullet?: () => void;
  onJobDescriptionChange: (jd: string) => void;
  onAtsResult: (result: AtsAnalysisResult) => void;
  onAddKeywordSkill: (keyword: string) => void;
  onApplyBulletRewrite: (target: FixBulletTarget | null, newText: string) => void;
}

export function JobDescriptionMatchPanel({
  mode,
  review,
  data,
  jobDescription,
  atsFeedback,
  selectedBulletTarget = null,
  fixRequestNonce = 0,
  onClearSelectedBullet,
  onJobDescriptionChange,
  onAtsResult,
  onAddKeywordSkill,
  onApplyBulletRewrite,
}: JobDescriptionMatchPanelProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [usageRefreshKey, setUsageRefreshKey] = useState(0);

  // Streaming bullet rewrite + Accept/Reject/Undo state
  const abortRef = useRef<AbortController | null>(null);
  const enhancerCardRef = useRef<HTMLDetailsElement | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [streamedRewrite, setStreamedRewrite] = useState("");
  const [streamedForTargetKey, setStreamedForTargetKey] = useState<string>("");
  const [selectedTone, setSelectedTone] = useState<"impact" | "concise" | "leadership">(
    "impact"
  );
  const [undoState, setUndoState] = useState<{
    target: FixBulletTarget | null;
    text: string;
  } | null>(null);
  const [quantifyOpen, setQuantifyOpen] = useState(false);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (fixRequestNonce > 0 && enhancerCardRef.current) {
      enhancerCardRef.current.open = true;
      enhancerCardRef.current.scrollIntoView({
        behavior: "auto",
        block: "center",
      });
    }
  }, [fixRequestNonce]);

  const rules = useMemo(() => rulesReport(data, jobDescription), [data, jobDescription]);
  const missingKeywords = atsFeedback?.missingKeywords ?? rules.missingKeywords;
  const firstExp = data.experience[0];

  const resolvedTargetBullet = (() => {
    if (!selectedBulletTarget) {
      return firstExp?.bullets?.[0]?.trim() || "";
    }
    if (selectedBulletTarget.section === "experience") {
      const exp = data.experience.find((e) => e.id === selectedBulletTarget.itemId);
      return (
        exp?.bullets?.[selectedBulletTarget.bulletIndex]?.trim() ?? selectedBulletTarget.text
      );
    }
    const proj = data.projects.find((p) => p.id === selectedBulletTarget.itemId);
    return (
      proj?.bullets?.[selectedBulletTarget.bulletIndex]?.trim() ?? selectedBulletTarget.text
    );
  })();

  const activeTargetKey = selectedBulletTarget
    ? `${selectedBulletTarget.section}:${selectedBulletTarget.itemId}:${selectedBulletTarget.bulletIndex}`
    : "default:first-experience";
  const beforeBullet = resolvedTargetBullet;
  const visibleStreamedRewrite =
    streamedForTargetKey === activeTargetKey ? streamedRewrite : "";

  const handleRunAtsMatch = async () => {
    const jd = jobDescription.trim();
    if (jd.length < 10) {
      toast.error("Paste a target job description first (at least 10 characters).");
      return;
    }

    setAnalyzing(true);
    const res = await analyzeAtsMatchAction({
      resumeData: data,
      jobDescription: jd,
    }).catch(() => ({ ok: false as const, error: "Connection failed. Please try again." }));
    setAnalyzing(false);
    setUsageRefreshKey((k) => k + 1);

    if (!res.ok) {
      toast.error("AI ATS match failed", { description: res.error });
      return;
    }

    onAtsResult(res.data);
    toast.success(
      `${res.data.semanticScore === undefined ? "Rules-only" : "Hybrid"} ATS match: ${res.data.score}%`,
      {
        description: `${res.data.missingKeywords.length} missing keywords identified.`,
      }
    );
  };

  const handleStreamBullet = async (toneOverride?: "impact" | "concise" | "leadership") => {
    if (!beforeBullet) {
      toast.error("Add an experience bullet first before rewriting.");
      return;
    }

    const toneToUse = toneOverride ?? selectedTone;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStreaming(true);
    setStreamError(null);
    setStreamedRewrite("");
    setStreamedForTargetKey(activeTargetKey);

    const result = await streamAiText(
      {
        feature: "bullet",
        bullet: beforeBullet,
        role:
          selectedBulletTarget?.roleOrProject || data.personalInfo.role || "Software Engineer",
        tone: toneToUse,
        jobDescription: jobDescription || undefined,
      },
      {
        signal: controller.signal,
        onChunk: (accumulated) => {
          setStreamedRewrite(accumulated.replace(/^[-•*]\s*/, ""));
        },
      }
    );

    setStreaming(false);
    setUsageRefreshKey((k) => k + 1);

    if (!result.ok) {
      setStreamError(result.error);
      toast.error("Bullet rewrite failed", { description: result.error });
      return;
    }

    if (result.aborted) {
      toast.info("Stopped streaming rewrite");
    }
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
  };

  const handleAcceptRewrite = () => {
    const clean = visibleStreamedRewrite.trim();
    if (!clean) return;
    setUndoState({ target: selectedBulletTarget, text: beforeBullet });
    onApplyBulletRewrite(selectedBulletTarget, clean);
    setStreamedRewrite("");
    toast.success("Rewrite applied", {
      description: "Use Undo anytime to restore the original bullet.",
    });
  };

  const handleRejectRewrite = () => {
    abortRef.current?.abort();
    setStreamedRewrite("");
    setStreamError(null);
  };

  const handleUndoRewrite = () => {
    if (!undoState) return;
    onApplyBulletRewrite(undoState.target, undoState.text);
    setUndoState(null);
    toast.info("Restored previous bullet");
  };

  const check = (
    <Button
      variant={review ? "outline" : "default"}
      loading={analyzing}
      onClick={handleRunAtsMatch}
    >
      {mode === "cloud" ? "Run AI check" : "Save for AI check"}
    </Button>
  );

  return (
    <div className="mx-auto max-w-[640px]">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl lg:text-[28px]">Job match</h1>
        {review && (
          <Button variant="link" size="sm" className="px-0 sm:text-sm" onClick={review.history}>
            <History />
            Version history
          </Button>
        )}
      </div>
      <div className="flex items-center gap-4 rounded-2xl bg-(--navy) p-4 text-white sm:gap-5 sm:p-6">
        <ScoreDial score={rules.score} compact />
        <div>
          <h2 className="text-lg sm:text-xl">Resume score</h2>
          <p className="mt-1 text-[13px] text-blue-100">Rules only · Out of 100</p>
          {review?.before !== undefined && review.before !== rules.score && (
            <p className="mt-1 text-sm font-bold text-(--highlight)">
              {rules.score > review.before ? "+" : ""}
              {rules.score - review.before} since {review.before}/100
            </p>
          )}
        </div>
      </div>
      <Textarea
        id="editor-jd-input"
        label="Job description"
        data-native-undo="true"
        rows={5}
        showCount
        maxCount={50_000}
        maxLength={50_000}
        wrapperClassName="mt-5 space-y-3 sm:mt-7 [&_label]:text-sm [&_label]:font-bold"
        className="h-32 resize-y px-4 py-3 sm:h-36"
        value={jobDescription}
        onChange={(e) => onJobDescriptionChange(e.target.value)}
        placeholder="Paste the job description to check your match…"
      />
      <div
        className={cn(
          "mt-4 grid gap-2.5",
          review && "grid-cols-2 max-[360px]:[&_button]:px-1 max-[360px]:[&_button]:text-xs"
        )}
      >
        {review && (
          <Button onClick={review.tailor}>
            <Sparkles />
            Tailor to job
          </Button>
        )}
        {mode === "guest" ? <GuestActionGate>{check}</GuestActionGate> : check}
      </div>
      <AiUsageMeter
        refreshKey={usageRefreshKey}
        className="my-2 border-0 px-0 text-[13px] text-ink-muted"
        compact
      />
      {analyzing && <ScanProgress compact />}
      {!analyzing && atsFeedback && typeof atsFeedback.semanticScore === "number" && (
        <div className="my-3 flex items-center justify-between gap-3 rounded-xl bg-accent-tint p-4">
          <strong>AI-assisted score</strong>
          <strong className="text-lg text-accent-ink">{atsFeedback.score}/100</strong>
        </div>
      )}
      <div className="divide-y divide-hairline border-t border-hairline [&_summary]:px-0 [&_details>div]:px-0">
        <Disclosure title="Keywords" icon={ScanLine}>
          <div className="space-y-3">
            {!!rules.matchedKeywords.length && (
              <p className="wrap-anywhere">
                <strong>Matched</strong> · {rules.matchedKeywords.join(", ")}
              </p>
            )}
            {missingKeywords.length ? (
              <>
                <p className="text-ink-muted">Add a missing skill only if you have it.</p>
                <div className="flex flex-wrap gap-2">
                  {missingKeywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => onAddKeywordSkill(kw)}
                      className="flex min-h-11 max-w-full items-center gap-1 rounded-xl bg-accent-tint px-3 text-sm font-semibold wrap-anywhere text-accent-ink"
                    >
                      {kw}
                      <Plus size={15} aria-hidden />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-ink-muted">
                {jobDescription.trim()
                  ? "No missing keywords detected."
                  : "Add a job description to compare keywords."}
              </p>
            )}
          </div>
        </Disclosure>
        <Disclosure title="Score breakdown" icon={ChartNoAxesCombined}>
          <div className="flex flex-wrap justify-between gap-2 text-xs font-bold">
            <span>Keywords {rules.keywordScore}%</span>
            <span>Impact {rules.impactScore}%</span>
            <span>Formatting {rules.formattingScore}%</span>
          </div>
          <ScoreBreakdown report={atsFeedback?.breakdown ? atsFeedback : rules} embedded />
        </Disclosure>
        <details ref={enhancerCardRef} className="group/bullet">
          <summary className="flex min-h-14 items-center gap-2.5 text-sm font-bold">
            <PencilLine size={18} />
            Rewrite a bullet
            <ChevronDown size={17} className="ml-auto group-open/bullet:rotate-180" />
          </summary>
          <Card
            elevation="1"
            className={cn(selectedBulletTarget && "ring-2 ring-accent-ink/40")}
          >
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {undoState && (
                  <Button variant="ghost" size="xs" onClick={handleUndoRewrite}>
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Undo
                  </Button>
                )}

                {mode === "cloud" ? (
                  streaming ? (
                    <Button variant="destructive" size="xs" onClick={handleStopStream}>
                      <Square className="h-3 w-3" aria-hidden="true" />
                      Stop
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="outline"
                        size="xs"
                        disabled={!beforeBullet}
                        onClick={() => setQuantifyOpen(true)}
                      >
                        <Target className="h-3 w-3 text-accent-ink" aria-hidden="true" />
                        Quantify-It
                      </Button>
                      <Button
                        variant="outline"
                        size="xs"
                        disabled={!beforeBullet}
                        onClick={() => void handleStreamBullet()}
                        className="border-accent-ink/30 bg-accent-tint text-accent-ink hover:bg-accent-tint/80"
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Stream rewrite
                      </Button>
                    </>
                  )
                ) : (
                  <>
                    <GuestActionGate>
                      <Button variant="outline" size="xs">
                        <Target className="h-3 w-3 text-accent-ink" aria-hidden="true" />
                        Quantify-It
                      </Button>
                    </GuestActionGate>
                    <GuestActionGate>
                      <Button
                        variant="outline"
                        size="xs"
                        className="border-accent-ink/30 bg-accent-tint text-accent-ink"
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Sync to rewrite
                      </Button>
                    </GuestActionGate>
                  </>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-ink">
                    {selectedBulletTarget
                      ? `Selected bullet (${selectedBulletTarget.roleOrProject} · #${selectedBulletTarget.bulletIndex + 1})`
                      : "Current bullet"}
                  </h3>
                  {selectedBulletTarget && onClearSelectedBullet && (
                    <button
                      type="button"
                      onClick={onClearSelectedBullet}
                      className="min-h-11 cursor-pointer text-sm font-medium text-ink-muted hover:text-ink"
                    >
                      Reset target
                    </button>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {beforeBullet
                    ? `• ${beforeBullet}`
                    : "Add an experience bullet in the Experience tab to rewrite it with AI."}
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-ink">
                    Writing tone
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(["impact", "concise", "leadership"] as const).map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        disabled={streaming}
                        aria-pressed={selectedTone === tone}
                        onClick={() => {
                          setSelectedTone(tone);
                          if (mode === "cloud" && visibleStreamedRewrite) {
                            void handleStreamBullet(tone);
                          }
                        }}
                        className={cn(
                          "min-h-11 cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-medium capitalize transition-colors disabled:opacity-50",
                          selectedTone === tone
                            ? "border-accent-ink bg-accent-ink text-white dark:text-canvas"
                            : "border-hairline bg-canvas text-ink-muted hover:text-ink"
                        )}
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>

                {streamError && (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 rounded-md border border-danger/25 bg-danger-tint px-3 py-2 text-xs text-danger"
                  >
                    <span>{streamError}</span>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => void handleStreamBullet()}
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Retry
                    </Button>
                  </div>
                )}

                {visibleStreamedRewrite ? (
                  <div className="space-y-2.5">
                    <WordDiffView before={beforeBullet} after={visibleStreamedRewrite} />
                    {streaming && (
                      <p className="font-mono text-[11px] text-accent-ink">
                        Writing your suggestion…
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-md border border-dashed border-hairline bg-canvas p-3.5 text-xs leading-relaxed text-ink-muted">
                    No rewrite generated yet. Click{" "}
                    <span className="font-semibold text-ink">
                      {mode === "cloud" ? "Stream rewrite" : "Sync to rewrite"}
                    </span>{" "}
                    to stream a grounded XYZ rewrite (uses <code>[add metric]</code> instead of
                    inventing numbers).
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {visibleStreamedRewrite && !streaming && (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => void handleStreamBullet()}>
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Retry
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleRejectRewrite}>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject
                    </Button>
                  </>
                )}
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleAcceptRewrite}
                  disabled={!visibleStreamedRewrite.trim() || streaming}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Apply
                </Button>
              </div>
            </CardContent>
          </Card>
        </details>
      </div>
      {mode === "cloud" && (
        <div className="my-3 text-center">
          <AiFeedback area="Job match" />
        </div>
      )}

      {atsFeedback?.fixes && atsFeedback.fixes.length > 0 && (
        <Card elevation="1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Actionable ATS suggestions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5">
              {atsFeedback.fixes.map((fix, idx) => (
                <li
                  key={idx}
                  className="rounded-md border border-warn/25 bg-warn-tint p-3 text-xs"
                >
                  <p className="font-semibold text-warn">
                    {fix.section}: {fix.issue}
                  </p>
                  <p className="mt-0.5 text-ink">{fix.suggestion}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <QuantifyItDialog
        open={quantifyOpen}
        onOpenChange={setQuantifyOpen}
        originalBullet={beforeBullet}
        role={
          selectedBulletTarget?.roleOrProject || data.personalInfo.role || "Software Engineer"
        }
        jobDescription={jobDescription}
        onApplyBullet={(newBullet) => {
          setUndoState({ target: selectedBulletTarget, text: beforeBullet });
          onApplyBulletRewrite(selectedBulletTarget, newBullet);
          setUsageRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
}

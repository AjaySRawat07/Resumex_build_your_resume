"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Minimize2,
  RefreshCw,
  Scissors,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  applyBulletTrims,
  describeDesignChanges,
  isAtSafeReadableFloor,
  MAX_FIT_ATTEMPTS,
  rankBulletsToTrim,
  type FitProgressUpdate,
  type FitToOnePageResult,
} from "@/lib/fit-to-one-page";
import type { ResumeData, ResumeDesignConfig } from "@/types/resume";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface FitToOnePageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: ResumeData;
  templateId: string;
  accentColor: string;
  designConfig: ResumeDesignConfig;
  jobDescription: string;
  onApplyFitChanges: (changes: {
    data?: ResumeData;
    designConfig: ResumeDesignConfig;
  }) => void;
  onMeasuredPdfPages: (
    pageCount: number,
    snapshot?: { data?: ResumeData; designConfig?: ResumeDesignConfig }
  ) => void;
  onUndo: () => void;
  onJumpToDesign: () => void;
}

export function FitToOnePageDialog({
  open,
  onOpenChange,
  data,
  templateId,
  accentColor,
  designConfig,
  jobDescription,
  onApplyFitChanges,
  onMeasuredPdfPages,
  onUndo,
  onJumpToDesign,
}: FitToOnePageDialogProps) {
  const [phase, setPhase] = useState<"running" | "result" | "error">("running");
  const [progress, setProgress] = useState<FitProgressUpdate>({
    attempt: 1,
    totalAttempts: MAX_FIT_ATTEMPTS,
    label: "Current layout",
  });
  const [result, setResult] = useState<FitToOnePageResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [rechecking, setRechecking] = useState(false);
  const [trimNotice, setTrimNotice] = useState<string | null>(null);
  const [appliedChangesCount, setAppliedChangesCount] = useState(0);
  const [startingDesign, setStartingDesign] =
    useState<ResumeDesignConfig>(designConfig);
  const [workingData, setWorkingData] = useState<ResumeData>(data);

  const abortRef = useRef<AbortController | null>(null);
  const latestPropsRef = useRef({
    data,
    templateId,
    accentColor,
    designConfig,
    jobDescription,
    onApplyFitChanges,
    onMeasuredPdfPages,
  });

  useEffect(() => {
    latestPropsRef.current = {
      data,
      templateId,
      accentColor,
      designConfig,
      jobDescription,
      onApplyFitChanges,
      onMeasuredPdfPages,
    };
  }, [
    data,
    templateId,
    accentColor,
    designConfig,
    jobDescription,
    onApplyFitChanges,
    onMeasuredPdfPages,
  ]);

  const executeFit = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const snap = latestPropsRef.current;

    try {
      const { runBrowserFitToOnePage } = await import("@/lib/pdf-page-counter");
      if (controller.signal.aborted) return;

      setStartingDesign(snap.designConfig);
      setWorkingData(snap.data);

      const fitResult = await runBrowserFitToOnePage({
        data: snap.data,
        templateId: snap.templateId,
        accentColor: snap.accentColor,
        designConfig: snap.designConfig,
        jobDescription: snap.jobDescription,
        signal: controller.signal,
        onProgress: (update) => {
          if (!controller.signal.aborted) {
            setProgress(update);
          }
        },
      });

      if (controller.signal.aborted) return;

      setResult(fitResult);
      setSelectedIds(new Set());
      setTrimNotice(null);
      setPhase("result");

      if (fitResult.status === "already_one_page") {
        snap.onMeasuredPdfPages(fitResult.finalPageCount, {
          data: snap.data,
          designConfig: snap.designConfig,
        });
      } else if (fitResult.status === "fitted") {
        snap.onApplyFitChanges({ designConfig: fitResult.recommendedDesign });
        snap.onMeasuredPdfPages(fitResult.finalPageCount, {
          data: snap.data,
          designConfig: fitResult.recommendedDesign,
        });
        setAppliedChangesCount((c) => c + 1);
        toast.success("Fitted resume to 1 verified PDF page", {
          description: "Press Ctrl+Z anytime to undo layout adjustments.",
        });
      } else {
        // Real PDF still > 1 page at safe readable floor; keep current layout until user confirms
        snap.onMeasuredPdfPages(fitResult.initialPageCount, {
          data: snap.data,
          designConfig: snap.designConfig,
        });
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setErrorMsg(
        err instanceof Error && err.message
          ? "Could not measure the exported PDF right now. Click Retry to try again."
          : "Could not measure the exported PDF right now."
      );
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void executeFit();
    return () => {
      abortRef.current?.abort();
    };
  }, [open, executeFit]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      abortRef.current?.abort();
      setPhase("running");
      setResult(null);
      setErrorMsg(null);
      setSelectedIds(new Set());
      setRechecking(false);
      setTrimNotice(null);
      setAppliedChangesCount(0);
      setProgress({
        attempt: 1,
        totalAttempts: MAX_FIT_ATTEMPTS,
        label: "Current layout",
      });
    }
    onOpenChange(nextOpen);
  };

  const handleRetry = () => {
    setPhase("running");
    setErrorMsg(null);
    setResult(null);
    setProgress({
      attempt: 1,
      totalAttempts: MAX_FIT_ATTEMPTS,
      label: "Current layout",
    });
    void executeFit();
  };

  const toggleBulletId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleApplyCompactOnly = () => {
    if (!result) return;
    onApplyFitChanges({ designConfig: result.recommendedDesign });
    onMeasuredPdfPages(result.finalPageCount, {
      data: workingData,
      designConfig: result.recommendedDesign,
    });
    setAppliedChangesCount((c) => c + 1);
    toast.success("Applied compact readable layout", {
      description: `Real PDF is ${result.finalPageCount} pages. Trim bullets or shorten sections to reach 1 page.`,
    });
    handleOpenChange(false);
  };

  const handleTrimAndRecheck = async () => {
    if (!result || selectedIds.size === 0 || rechecking) return;

    const trimmedCount = selectedIds.size;
    const trimmedData = applyBulletTrims(workingData, selectedIds);
    const nextDesign = result.recommendedDesign;

    setRechecking(true);
    setErrorMsg(null);
    setTrimNotice(null);

    try {
      onApplyFitChanges({ data: trimmedData, designConfig: nextDesign });
      setWorkingData(trimmedData);
      setAppliedChangesCount((c) => c + 1);

      const { measureRealPdfPageCount } = await import(
        "@/lib/pdf-page-counter"
      );
      const { pageCount } = await measureRealPdfPageCount({
        data: trimmedData,
        templateId,
        accentColor,
        designConfig: nextDesign,
      });

      onMeasuredPdfPages(pageCount, {
        data: trimmedData,
        designConfig: nextDesign,
      });

      if (pageCount <= 1) {
        setResult({
          ...result,
          status: "fitted",
          finalPageCount: pageCount,
          trimSuggestions: [],
        });
        setSelectedIds(new Set());
        toast.success("Resume now fits on 1 verified PDF page", {
          description: `Trimmed ${trimmedCount} bullet${trimmedCount === 1 ? "" : "s"} and applied safe compact layout.`,
        });
      } else {
        const remaining = rankBulletsToTrim(trimmedData, jobDescription, {
          hiddenSections: nextDesign.hiddenSections,
        });
        setResult({
          ...result,
          status: "needs_trim",
          finalPageCount: pageCount,
          trimSuggestions: remaining,
        });
        setSelectedIds(new Set());
        setTrimNotice(
          `Trimmed ${trimmedCount} bullet${trimmedCount === 1 ? "" : "s"}. Real PDF is now ${pageCount} pages — select more bullets or shorten Summary/Education.`
        );
      }
    } catch {
      setErrorMsg(
        "Bullets were trimmed, but PDF re-check failed. Click Retry to measure again."
      );
      setPhase("error");
    } finally {
      setRechecking(false);
    }
  };

  const handleUndoApplied = () => {
    for (let i = 0; i < appliedChangesCount; i += 1) {
      onUndo();
    }
    setAppliedChangesCount(0);
    toast.info("Reverted Fit to One Page changes");
    handleOpenChange(false);
  };

  const designDiffs = result
    ? describeDesignChanges(startingDesign, result.recommendedDesign)
    : [];
  const hasJd = jobDescription.trim().length >= 15;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-24px)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Minimize2
              className="h-4 w-4 text-accent-ink"
              aria-hidden="true"
            />
            Fit to One Page
          </DialogTitle>
          <DialogDescription>
            Measures the real exported PDF page count (up to {MAX_FIT_ATTEMPTS}{" "}
            safe attempts) without shrinking typography below readable limits.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {phase === "running" && (
            <div
              role="status"
              aria-live="polite"
              data-testid="fit-running-state"
              className="flex flex-col items-center justify-center gap-3 rounded-lg border border-hairline bg-canvas px-4 py-10 text-center"
            >
              <Loader2
                className="h-6 w-6 animate-spin text-accent-ink"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink">
                  Checking real exported PDF — Attempt {progress.attempt} of{" "}
                  {progress.totalAttempts}
                </p>
                <p className="text-xs text-ink-muted">{progress.label}</p>
              </div>
              <p className="max-w-md text-[11px] text-ink-muted">
                HTML height is only a quick estimate; Resumix verifies each
                candidate against the actual vector PDF pages.
              </p>
            </div>
          )}

          {phase === "error" && (
            <div
              role="alert"
              className="space-y-3 rounded-lg border border-danger/30 bg-danger-tint p-4 text-xs text-danger"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  {errorMsg ?? "Unable to verify PDF page count."}
                </p>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenChange(false)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  onClick={handleRetry}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </Button>
              </div>
            </div>
          )}

          {phase === "result" && result && (
            <>
              {/* Status Summary Banner */}
              {result.status === "already_one_page" && (
                <div
                  data-testid="fit-result-already-one-page"
                  className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-signal/30 bg-signal-tint/50 p-4"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-signal"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-ink">
                        Already fits on 1 page
                      </p>
                      <p className="text-xs text-ink-muted">
                        Your real exported PDF is verified at 1 page. No
                        spacing, margin, or font changes were needed.
                      </p>
                    </div>
                  </div>
                  <Badge variant="pass">1 page · Verified PDF</Badge>
                </div>
              )}

              {result.status === "fitted" && (
                <div
                  data-testid="fit-result-fitted"
                  className="space-y-3 rounded-lg border border-signal/30 bg-signal-tint/50 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <FileCheck2
                        className="mt-0.5 h-5 w-5 shrink-0 text-signal"
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-ink">
                          Fitted to 1 verified PDF page
                        </p>
                        <p className="text-xs text-ink-muted">
                          Reduced from {result.initialPageCount} pages to 1 page
                          in {result.attempts.length} real PDF check
                          {result.attempts.length === 1 ? "" : "s"}.
                        </p>
                      </div>
                    </div>
                    <Badge variant="pass">1 page · Verified PDF</Badge>
                  </div>

                  {designDiffs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {designDiffs.map((diff) => (
                        <Badge
                          key={diff}
                          variant="outline"
                          className="bg-surface text-[11px]"
                        >
                          {diff}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {result.status === "needs_trim" && (
                <div
                  data-testid="fit-result-needs-trim"
                  className="space-y-3 rounded-lg border border-warn/35 bg-warn-tint/40 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle
                        className="mt-0.5 h-5 w-5 shrink-0 text-warn"
                        aria-hidden="true"
                      />
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-ink">
                          Still {result.finalPageCount} pages at readable
                          minimum
                        </p>
                        <p className="text-xs leading-relaxed text-ink-muted">
                          Resumix checked {result.attempts.length} safe layout
                          step{result.attempts.length === 1 ? "" : "s"} down to
                          compact spacing, narrow margins, and compact font —
                          never below readable limits. Trim a few lower-value
                          bullets below to reach 1 page.
                        </p>
                      </div>
                    </div>
                    <Badge variant="warn">
                      {result.finalPageCount} pages · Verified PDF
                    </Badge>
                  </div>

                  {trimNotice && (
                    <p
                      role="status"
                      className="rounded-md border border-hairline bg-surface px-3 py-2 text-xs text-ink"
                    >
                      {trimNotice}
                    </p>
                  )}
                </div>
              )}

              {/* Compact Attempt Trail */}
              <div className="rounded-md border border-hairline bg-canvas p-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                  Real PDF checks ({result.attempts.length}/{MAX_FIT_ATTEMPTS}{" "}
                  max)
                </p>
                <ol className="space-y-1">
                  {result.attempts.map((rec) => (
                    <li
                      key={rec.attempt}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-ink-muted">
                        <span className="font-mono text-[11px] text-ink">
                          #{rec.attempt}
                        </span>{" "}
                        {rec.label}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[11px] font-semibold",
                          rec.pageCount <= 1 ? "text-signal" : "text-warn"
                        )}
                      >
                        {rec.pageCount} {rec.pageCount === 1 ? "page" : "pages"}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Ranked Bullet Trim Suggestions when still > 1 page */}
              {result.status === "needs_trim" && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-ink">
                        Suggested bullets to trim (lowest JD value first)
                      </h3>
                      <p className="text-[11px] text-ink-muted">
                        {hasJd
                          ? "Ranked against your target job description, metrics, recency, and line savings."
                          : "No job description pasted yet — ranked by quantification, phrasing, recency, and line length."}
                      </p>
                    </div>
                    {result.trimSuggestions.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={rechecking}
                          onClick={() => {
                            const topTwo = result.trimSuggestions
                              .slice(0, 2)
                              .map((s) => s.id);
                            setSelectedIds(new Set(topTwo));
                          }}
                        >
                          Select top{" "}
                          {Math.min(2, result.trimSuggestions.length)}
                        </Button>
                        {selectedIds.size > 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            disabled={rechecking}
                            onClick={() => setSelectedIds(new Set())}
                          >
                            Clear
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {result.trimSuggestions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-hairline bg-canvas px-4 py-6 text-center">
                      <p className="text-xs font-medium text-ink">
                        No experience or project bullets available to trim.
                      </p>
                      <p className="max-w-sm text-[11px] text-ink-muted">
                        Try shortening your Summary or hiding a secondary
                        section in Design &amp; layout.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          handleOpenChange(false);
                          onJumpToDesign();
                        }}
                      >
                        Open Design &amp; layout
                      </Button>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {result.trimSuggestions.map((item) => {
                        const checked = selectedIds.has(item.id);
                        const checkboxId = `trim-${item.id}`;
                        return (
                          <li key={item.id}>
                            <label
                              htmlFor={checkboxId}
                              className={cn(
                                "flex cursor-pointer items-start gap-3 rounded-md border p-3 text-xs transition-colors",
                                checked
                                  ? "border-accent-ink bg-accent-tint/40"
                                  : "border-hairline bg-surface hover:border-ink-muted/40"
                              )}
                            >
                              <input
                                id={checkboxId}
                                type="checkbox"
                                checked={checked}
                                disabled={rechecking}
                                onChange={() => toggleBulletId(item.id)}
                                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-hairline accent-accent-ink"
                              />
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="font-semibold text-ink">
                                    {item.entryTitle}
                                  </span>
                                  <span className="font-mono text-[10px] text-ink-muted">
                                    Saves ~{item.estimatedLinesSaved}{" "}
                                    {item.estimatedLinesSaved === 1
                                      ? "line"
                                      : "lines"}
                                  </span>
                                </div>
                                <p className="leading-relaxed text-ink-muted">
                                  • {item.text}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {item.reasons.map((reason) => (
                                    <Badge
                                      key={reason}
                                      variant="outline"
                                      className="text-[10px]"
                                    >
                                      {reason}
                                    </Badge>
                                  ))}
                                  {item.isLastBulletInEntry && (
                                    <Badge
                                      variant="warn"
                                      className="text-[10px]"
                                    >
                                      Only bullet in entry
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {/* Footer Actions */}
              <DialogFooter className="flex-wrap justify-between gap-2 pt-1 sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {appliedChangesCount > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={rechecking}
                      onClick={handleUndoApplied}
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Undo changes
                    </Button>
                  )}
                  {result.status === "needs_trim" &&
                    !isAtSafeReadableFloor(startingDesign) &&
                    appliedChangesCount === 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={rechecking}
                        onClick={handleApplyCompactOnly}
                      >
                        Apply compact layout only
                      </Button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {result.status === "needs_trim" ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={rechecking}
                        onClick={() => handleOpenChange(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        loading={rechecking}
                        disabled={selectedIds.size === 0 || rechecking}
                        onClick={() => void handleTrimAndRecheck()}
                      >
                        {!rechecking && (
                          <Scissors
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        {rechecking
                          ? "Re-checking PDF..."
                          : `Trim selected (${selectedIds.size}) & re-check PDF`}
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      onClick={() => handleOpenChange(false)}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Done
                    </Button>
                  )}
                </div>
              </DialogFooter>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

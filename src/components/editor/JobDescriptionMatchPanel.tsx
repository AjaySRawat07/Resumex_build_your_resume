"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Info,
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
import {
  analyzeAtsMatchAction,
  type AtsAnalysisResult,
} from "@/actions/ai";
import { streamAiText } from "@/lib/ai-stream-client";
import type { FixBulletTarget } from "@/lib/keyword-highlight";
import type { ResumeData } from "@/types/resume";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import { QuantifyItDialog } from "@/components/editor/QuantifyItDialog";
import { AiUsageMeter } from "@/components/shared/AiUsageMeter";
import { ScanProgress, ScoreBreakdown } from "@/components/shared/ScanProgress";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { ScoreRing } from "@/components/shared/ScoreRing";
import { WordDiffView } from "@/components/shared/WordDiffView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

interface JobDescriptionMatchPanelProps {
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
  const [addedKeywords, setAddedKeywords] = useState<string[]>([]);

  // Streaming bullet rewrite + Accept/Reject/Undo state
  const abortRef = useRef<AbortController | null>(null);
  const enhancerCardRef = useRef<HTMLDivElement | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [streamedRewrite, setStreamedRewrite] = useState("");
  const [streamedForTargetKey, setStreamedForTargetKey] = useState<string>("");
  const [selectedTone, setSelectedTone] = useState<
    "impact" | "concise" | "leadership"
  >("impact");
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
      enhancerCardRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [fixRequestNonce]);

  const missingKeywords = atsFeedback?.missingKeywords ?? [];
  const firstExp = data.experience[0];

  const resolvedTargetBullet = (() => {
    if (!selectedBulletTarget) {
      return firstExp?.bullets?.[0]?.trim() || "";
    }
    if (selectedBulletTarget.section === "experience") {
      const exp = data.experience.find(
        (e) => e.id === selectedBulletTarget.itemId
      );
      return (
        exp?.bullets?.[selectedBulletTarget.bulletIndex]?.trim() ??
        selectedBulletTarget.text
      );
    }
    const proj = data.projects.find(
      (p) => p.id === selectedBulletTarget.itemId
    );
    return (
      proj?.bullets?.[selectedBulletTarget.bulletIndex]?.trim() ??
      selectedBulletTarget.text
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
      toast.error(
        "Paste a target job description first (at least 10 characters)."
      );
      return;
    }

    setAnalyzing(true);
    const res = await analyzeAtsMatchAction({
      resumeData: data,
      jobDescription: jd,
    }).catch(() => ({ok:false as const, error:"Connection failed. Please try again."}));
    setAnalyzing(false);
    setUsageRefreshKey((k) => k + 1);

    if (!res.ok) {
      toast.error("AI ATS match failed", { description: res.error });
      return;
    }

    onAtsResult(res.data);
    toast.success(`${res.data.semanticScore === undefined ? "Rules-only" : "Hybrid"} ATS match: ${res.data.score}%`, {
      description: `${res.data.missingKeywords.length} missing keywords identified.`,
    });
  };

  const handleStreamBullet = async (
    toneOverride?: "impact" | "concise" | "leadership"
  ) => {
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
          selectedBulletTarget?.roleOrProject ||
          data.personalInfo.role ||
          "Software Engineer",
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

  const handleClickMissingKeyword = (kw: string) => {
    if (addedKeywords.includes(kw)) return;
    setAddedKeywords((prev) => [...prev, kw]);
    onAddKeywordSkill(kw);
    toast.success(`Added "${kw}" to Skills`, {
      description: "Live A4 preview updated immediately.",
    });
  };

  const breakdownBars = atsFeedback
    ? [
        { label: "Keyword match", value: atsFeedback.keywordScore, tone: "accent" },
        { label: "ATS formatting", value: atsFeedback.formattingScore, tone: "signal" },
        { label: "Quantified impact", value: atsFeedback.impactScore, tone: "warn" },
        ...(atsFeedback.breakdown
          ? [
              {
                label: "Action verbs",
                value: atsFeedback.breakdown.actionVerbs,
                tone: "accent",
              },
              {
                label: "Section completeness",
                value: atsFeedback.breakdown.sectionCompleteness,
                tone: "signal",
              },
              {
                label: "Length & density",
                value: atsFeedback.breakdown.lengthDensity,
                tone: "signal",
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="space-y-5">
      {/* Live Daily AI Usage Meter */}
      <AiUsageMeter refreshKey={usageRefreshKey} />

      {mode === "cloud" && <AiFeedback area="Job match" />}
      {/* Card 1: Job Description Customizer & Hybrid ATS Breakdown */}
      <Card elevation="1">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
          <CardTitle>Job description customizer</CardTitle>

          {mode === "cloud" ? (
            <Button
              variant="accent"
              size="sm"
              loading={analyzing}
              onClick={handleRunAtsMatch}
            >
              {!analyzing && (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Run AI ATS match
            </Button>
          ) : (
            <GuestActionGate>
              <Button variant="accent" size="sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Run AI ATS match
              </Button>
            </GuestActionGate>
          )}
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <Textarea
            id="editor-jd-input"
            label="Target job description"
            data-native-undo="true"
            rows={12}
            showCount
            maxCount={50_000} maxLength={50_000}
            className="h-60 max-h-72 sm:h-72"
            value={jobDescription}
            onChange={(e) => onJobDescriptionChange(e.target.value)}
            placeholder="Paste the target job posting here to compare keywords and score ATS alignment..."
          />

          {analyzing && <ScanProgress compact />}
          {!analyzing && atsFeedback && (
            <div className="space-y-3 rounded-md border border-hairline bg-canvas p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <ScoreRing score={atsFeedback.score} size="sm" />
                <div className="flex flex-wrap items-center gap-1.5">
                  {typeof atsFeedback.deterministicScore === "number" && (
                    <Badge variant="secondary" className="font-mono">
                      Rules {atsFeedback.semanticScore === undefined ? 100 : 60}%: {atsFeedback.deterministicScore}%
                    </Badge>
                  )}
                  {typeof atsFeedback.semanticScore === "number" && (
                    <Badge variant="accent" className="font-mono">
                      AI 40%: {atsFeedback.semanticScore}%
                    </Badge>
                  )}
                </div>
              </div>

              <ScoreBreakdown report={atsFeedback} />
              <div className="grid gap-2.5 sm:grid-cols-2">
                {breakdownBars.map((bar) => (
                  <div key={bar.label}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">{bar.label}</span>
                      <span className="font-mono font-semibold tabular-nums text-ink">
                        {bar.value}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-300",
                          bar.tone === "signal"
                            ? "bg-signal"
                            : bar.tone === "warn"
                              ? "bg-warn"
                              : "bg-accent-ink"
                        )}
                        style={{ width: `${bar.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-ink">Missing keywords</h3>
            {missingKeywords.length === 0 ? (
              <p className="rounded-md border border-dashed border-hairline bg-canvas px-3.5 py-2.5 text-xs text-ink-muted">
                {atsFeedback
                  ? "No major missing keywords detected for this job description."
                  : "Paste a job description and run AI ATS match to surface missing keywords."}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {missingKeywords.map((kw, idx) => {
                  const isAdded = addedKeywords.includes(kw);
                  const toneClass =
                    idx % 2 === 0
                      ? "border-accent-ink/25 bg-accent-tint text-accent-ink"
                      : "border-signal/25 bg-signal-tint text-signal";

                  return (
                    <button
                      key={kw}
                      type="button"
                      disabled={isAdded}
                      onClick={() => handleClickMissingKeyword(kw)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1 rounded-[var(--radius-xs)] border px-2.5 py-1 text-xs font-semibold transition-transform hover:scale-[1.02] disabled:cursor-default disabled:opacity-55",
                        toneClass
                      )}
                    >
                      <span>{kw}</span>
                      {!isAdded && <Plus className="h-3 w-3" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Card 2: Streaming AI Bullet Enhancer with Word Diff + Accept/Reject/Undo */}
      <div ref={enhancerCardRef}>
        <Card
          elevation="1"
          className={cn(selectedBulletTarget && "ring-2 ring-accent-ink/40")}
        >
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
            <div className="flex items-center gap-1.5">
              <CardTitle>AI bullet enhancer</CardTitle>
              <Info className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {undoState && (
                <Button variant="ghost" size="xs" onClick={handleUndoRewrite}>
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Undo
                </Button>
              )}

            {mode === "cloud" ? (
              streaming ? (
                <Button
                  variant="destructive"
                  size="xs"
                  onClick={handleStopStream}
                >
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
                    <Target
                      className="h-3 w-3 text-accent-ink"
                      aria-hidden="true"
                    />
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
                    <Target
                      className="h-3 w-3 text-accent-ink"
                      aria-hidden="true"
                    />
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
                  className="cursor-pointer text-[11px] font-medium text-ink-muted hover:text-ink"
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
                Tone &amp; live before/after diff
              </h3>
              <div className="flex items-center gap-1.5">
                {(["impact", "concise", "leadership"] as const).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    disabled={streaming}
                    onClick={() => {
                      setSelectedTone(tone);
                      if (mode === "cloud" && visibleStreamedRewrite) {
                        void handleStreamBullet(tone);
                      }
                    }}
                    className={cn(
                      "cursor-pointer rounded-[var(--radius-xs)] border px-2 py-0.5 text-xs font-medium capitalize transition-colors disabled:opacity-50",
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
                <WordDiffView
                  before={beforeBullet}
                  after={visibleStreamedRewrite}
                />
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
                to stream a grounded XYZ rewrite (uses <code>[add metric]</code>{" "}
                instead of inventing numbers).
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {visibleStreamedRewrite && !streaming && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void handleStreamBullet()}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRejectRewrite}
                >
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
      </div>

      {/* Actionable Fixes */}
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
          selectedBulletTarget?.roleOrProject ||
          data.personalInfo.role ||
          "Software Engineer"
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

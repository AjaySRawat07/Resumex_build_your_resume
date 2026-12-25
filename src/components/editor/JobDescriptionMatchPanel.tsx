"use client";

import { useMemo, useEffect, useRef, useState } from "react";
import {
  History,
  ScanLine,
  ChartNoAxesCombined,
  PencilLine,
  ChevronDown,
  Plus,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { analyzeAtsMatchAction, type AtsAnalysisResult } from "@/actions/ai";
import type { FixBulletTarget } from "@/lib/keyword-highlight";
import type { ResumeData } from "@/types/resume";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import { RewriteActions } from "./RewriteActions";
import { AiUsageMeter } from "@/components/shared/AiUsageMeter";
import { ScanProgress, ScoreBreakdown } from "@/components/shared/ScanProgress";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { ScoreDial } from "@/components/shared/ScoreDial";
import { Disclosure } from "@/components/ui/disclosure";
import { rulesReport } from "@/lib/tailoring";
import type { ReviewActions } from "./ResumeIntelligence";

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

  const enhancerCardRef = useRef<HTMLDetailsElement | null>(null);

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
  const target = selectedBulletTarget;
  const entry = target
    ? data[target.section].find((item) => item.id === target.itemId)
    : data.experience[0];
  const index = target?.bulletIndex ?? 0;
  const beforeBullet = entry?.bullets[index]?.trim() ?? "";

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
        <h2 className="text-2xl lg:text-[28px]">Job match</h2>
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
          <h3 className="text-lg sm:text-xl">Resume score</h3>
          <p className="mt-1 text-[13px] text-blue-100">Rules-based · Out of 100</p>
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
      <div className="divide-y divide-hairline border-t border-hairline [&>details>summary]:px-0 [&>details>div]:px-0">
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
          <div className="mb-3 flex flex-wrap justify-between gap-2 text-xs font-bold">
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
          <div className="space-y-3 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm wrap-anywhere">
                {target
                  ? `Selected bullet (${target.roleOrProject} · #${index + 1})`
                  : "Current bullet"}
              </h3>
              {target && onClearSelectedBullet && (
                <Button variant="link" size="sm" onClick={onClearSelectedBullet}>
                  Reset target
                </Button>
              )}
            </div>
            <p className="rounded-xl bg-canvas p-4 text-sm leading-relaxed wrap-anywhere">
              {beforeBullet || "Add a bullet in Experience to get a rewrite."}
            </p>
            {beforeBullet && (
              <RewriteActions
                key={`${target?.section ?? "experience"}:${entry?.id}:${index}`}
                mode={mode}
                request={{
                  feature: "bullet",
                  bullet: beforeBullet,
                  role: target?.roleOrProject || data.personalInfo.role || "Software Engineer",
                  jobDescription: jobDescription || undefined,
                }}
                onApply={(text) => onApplyBulletRewrite(target, text)}
                onUsage={() => setUsageRefreshKey((key) => key + 1)}
              />
            )}
          </div>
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
            <CardTitle className="text-sm">Suggestions</CardTitle>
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
    </div>
  );
}

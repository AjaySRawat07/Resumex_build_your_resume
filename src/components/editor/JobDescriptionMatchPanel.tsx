"use client";

import { useState } from "react";
import { Info, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  analyzeAtsMatchAction,
  enhanceBulletAction,
  type AtsAnalysisResult,
  type BulletRewriteOption,
} from "@/actions/ai";
import type { ResumeData } from "@/types/resume";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

interface JobDescriptionMatchPanelProps {
  mode: "cloud" | "guest";
  data: ResumeData;
  jobDescription: string;
  atsFeedback: AtsAnalysisResult | null;
  onJobDescriptionChange: (jd: string) => void;
  onAtsResult: (result: AtsAnalysisResult) => void;
  onAddKeywordSkill: (keyword: string) => void;
  onApplyFirstBulletRewrite: (newText: string) => void;
}

export function JobDescriptionMatchPanel({
  mode,
  data,
  jobDescription,
  atsFeedback,
  onJobDescriptionChange,
  onAtsResult,
  onAddKeywordSkill,
  onApplyFirstBulletRewrite,
}: JobDescriptionMatchPanelProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [addedKeywords, setAddedKeywords] = useState<string[]>([]);
  const [rewrites, setRewrites] = useState<BulletRewriteOption[]>([]);
  const [selectedTone, setSelectedTone] = useState<
    "impact" | "concise" | "leadership"
  >("impact");
  const [applied, setApplied] = useState(false);

  const missingKeywords = atsFeedback?.missingKeywords ?? [];
  const firstExp = data.experience[0];
  const beforeBullet = firstExp?.bullets?.[0]?.trim() || "";
  const activeRewrite =
    rewrites.find((r) => r.tone === selectedTone) ?? rewrites[0] ?? null;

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
    });
    setAnalyzing(false);

    if (!res.ok) {
      toast.error("AI ATS match failed", { description: res.error });
      return;
    }

    onAtsResult(res.data);
    toast.success(`ATS match: ${res.data.score}%`, {
      description: `${res.data.missingKeywords.length} missing keywords identified.`,
    });
  };

  const handleGenerateBulletRewrites = async () => {
    if (!beforeBullet) {
      toast.error("Add an experience bullet first before rewriting.");
      return;
    }

    setPolishing(true);
    const res = await enhanceBulletAction({
      bullet: beforeBullet,
      role: data.personalInfo.role || "Software Engineer",
      jobDescription: jobDescription || undefined,
    });
    setPolishing(false);

    if (!res.ok) {
      toast.error("Bullet rewrite failed", { description: res.error });
      return;
    }

    setRewrites(res.rewrites);
    setApplied(false);
    toast.success("Generated 3 grounded bullet rewrites");
  };

  const handleClickMissingKeyword = (kw: string) => {
    if (addedKeywords.includes(kw)) return;
    setAddedKeywords((prev) => [...prev, kw]);
    onAddKeywordSkill(kw);
    toast.success(`Added "${kw}" to Skills`, {
      description: "Live A4 preview updated immediately.",
    });
  };

  const handleApply = () => {
    if (!activeRewrite) return;
    onApplyFirstBulletRewrite(activeRewrite.text);
    setApplied(true);
    toast.success("Rewrite applied", {
      description: "Your first experience bullet is updated in the live preview.",
    });
  };

  return (
    <div className="space-y-5">
      {/* Card 1: Job Description Customizer */}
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
            label="Target job description"
            rows={5}
            value={jobDescription}
            onChange={(e) => onJobDescriptionChange(e.target.value)}
            placeholder="Paste the target job posting here to compare keywords and score ATS alignment..."
          />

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

      {/* Card 2: AI Bullet Enhancer */}
      <Card elevation="1">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
          <div className="flex items-center gap-1.5">
            <CardTitle>AI bullet enhancer</CardTitle>
            <Info className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          </div>

          {mode === "cloud" ? (
            <Button
              variant="outline"
              size="xs"
              loading={polishing}
              disabled={!beforeBullet}
              onClick={handleGenerateBulletRewrites}
              className="border-accent-ink/30 bg-accent-tint text-accent-ink hover:bg-accent-tint/80"
            >
              {!polishing && (
                <Sparkles className="h-3 w-3" aria-hidden="true" />
              )}
              Generate with Gemini
            </Button>
          ) : (
            <GuestActionGate>
              <Button
                variant="outline"
                size="xs"
                className="border-accent-ink/30 bg-accent-tint text-accent-ink"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Sign in to rewrite
              </Button>
            </GuestActionGate>
          )}
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <div className="space-y-1">
            <h3 className="text-xs font-semibold text-ink">Before</h3>
            <p className="text-xs leading-relaxed text-ink-muted">
              {beforeBullet
                ? `• ${beforeBullet}`
                : "Add an experience bullet in the Experience tab to rewrite it with Gemini."}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-ink">
                AI suggested impact rewrite
              </h3>
              <div className="flex items-center gap-1.5">
                {(["impact", "concise", "leadership"] as const).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    disabled={rewrites.length === 0}
                    onClick={() => {
                      setSelectedTone(tone);
                      setApplied(false);
                    }}
                    className={cn(
                      "cursor-pointer rounded-[var(--radius-xs)] border px-2 py-0.5 text-xs font-medium capitalize transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                      selectedTone === tone && rewrites.length > 0
                        ? "border-accent-ink bg-accent-ink text-white dark:text-canvas"
                        : "border-hairline bg-canvas text-ink-muted hover:text-ink"
                    )}
                  >
                    {tone}
                  </button>
                ))}
              </div>
            </div>

            {activeRewrite ? (
              <div className="rounded-md border border-signal/30 bg-signal-tint p-3.5 text-xs leading-relaxed text-ink">
                • {activeRewrite.text}
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-hairline bg-canvas p-3.5 text-xs leading-relaxed text-ink-muted">
                No rewrite generated yet. Click{" "}
                <span className="font-semibold text-ink">
                  {mode === "cloud"
                    ? "Generate with Gemini"
                    : "Sign in to rewrite"}
                </span>{" "}
                to create 3 grounded XYZ options for your first bullet.
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button
              variant="default"
              size="sm"
              onClick={handleApply}
              disabled={!activeRewrite || applied}
            >
              {applied ? "Applied" : "Apply"}
            </Button>
          </div>
        </CardContent>
      </Card>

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
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  Info,
  Loader2,
  Plus,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  analyzeAtsMatchAction,
  enhanceBulletAction,
  type AtsAnalysisResult,
  type BulletRewriteOption,
} from "@/actions/ai";
import type { ResumeData } from "@/types/resume";
import { Textarea } from "@/components/ui/textarea";
import { ShimmerButton } from "@/components/motion/ShimmerButton";
import { GuestActionGate } from "@/components/editor/GuestActionGate";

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
      toast.error("AI ATS Match failed", { description: res.error });
      return;
    }

    onAtsResult(res.data);
    toast.success(`AI ATS Score: ${res.data.score}%`, {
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
      toast.error("AI Bullet Enhancer failed", { description: res.error });
      return;
    }

    setRewrites(res.rewrites);
    setApplied(false);
    toast.success("Generated 3 XYZ bullet rewrites");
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
    toast.success("AI impact rewrite applied", {
      description: "Experience bullet updated in live preview.",
    });
  };

  return (
    <div className="space-y-5">
      {/* Card 1: Job Description Customizer */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold tracking-tight text-[#0F172A] dark:text-white">
            Job Description Customizer
          </h2>

          {mode === "cloud" ? (
            <ShimmerButton
              size="sm"
              onClick={handleRunAtsMatch}
              disabled={analyzing}
              className="h-8.5 rounded-lg px-3.5 text-xs"
            >
              {analyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Run AI ATS Match
            </ShimmerButton>
          ) : (
            <GuestActionGate>
              <ShimmerButton size="sm" className="h-8.5 rounded-lg px-3.5 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Run AI ATS Match
              </ShimmerButton>
            </GuestActionGate>
          )}
        </div>

        <Textarea
          rows={5}
          value={jobDescription}
          onChange={(e) => onJobDescriptionChange(e.target.value)}
          placeholder="Paste the target job description here to compare keywords and score ATS match..."
          className="mt-3.5 resize-none rounded-xl border-zinc-200/90 bg-[#FAF9F6]/60 text-[13px] leading-relaxed text-[#1E293B] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        />

        <div className="mt-4 space-y-2.5">
          <p className="text-[13px] font-bold text-[#0F172A] dark:text-white">
            Missing Keywords
          </p>
          {missingKeywords.length === 0 ? (
            <p className="rounded-xl border border-dashed border-zinc-200 bg-[#FAF9F6]/70 px-3.5 py-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
              {atsFeedback
                ? "No major missing keywords detected for this job description."
                : "Paste a job description and run AI ATS Match to identify missing keywords."}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {missingKeywords.map((kw, idx) => {
                const isAdded = addedKeywords.includes(kw);
                const toneClass =
                  idx % 3 === 0
                    ? "border-indigo-200 bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : idx % 3 === 1
                    ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300"
                    : "border-emerald-200 bg-[#ECFDF5] text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300";

                return (
                  <button
                    key={kw}
                    type="button"
                    disabled={isAdded}
                    onClick={() => handleClickMissingKeyword(kw)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-all hover:scale-[1.02] disabled:cursor-default disabled:opacity-55",
                      toneClass
                    )}
                  >
                    <span>{kw}</span>
                    {!isAdded && <Plus className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Card 2: AI Bullet Enhancer */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <h2 className="text-[16px] font-bold tracking-tight text-[#0F172A] dark:text-white">
              AI Bullet Enhancer
            </h2>
            <Info className="h-3.5 w-3.5 text-zinc-400" />
          </div>

          {mode === "cloud" ? (
            <button
              type="button"
              onClick={handleGenerateBulletRewrites}
              disabled={polishing || !beforeBullet}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5] hover:bg-[#EEF2FF] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {polishing ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              Generate with Gemini
            </button>
          ) : (
            <GuestActionGate>
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5] hover:bg-[#EEF2FF]"
              >
                <Sparkles className="h-3 w-3" />
                Sign in to Rewrite
              </button>
            </GuestActionGate>
          )}
        </div>

        <div className="mt-4 space-y-1">
          <p className="text-[12.5px] font-bold text-[#0F172A] dark:text-white">
            Before
          </p>
          <p className="text-[12.5px] text-zinc-600 dark:text-zinc-400">
            {beforeBullet
              ? `• ${beforeBullet}`
              : "Add an experience bullet in the Experience tab to rewrite it with Gemini."}
          </p>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12.5px] font-bold text-[#0F172A] dark:text-white">
              AI Suggested Impact Rewrite
            </p>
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
                    "cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                    selectedTone === tone && rewrites.length > 0
                      ? "bg-[#4F46E5] text-white"
                      : "border border-zinc-200 bg-[#FAF9F6] text-zinc-600 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  )}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>

          {activeRewrite ? (
            <div className="rounded-xl border border-emerald-200/80 bg-[#D1FAE5]/65 p-3.5 text-[13px] leading-relaxed text-[#064E3B] dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
              • {activeRewrite.text}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-zinc-200 bg-[#FAF9F6]/70 p-3.5 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
              No rewrite generated yet. Click{" "}
              <span className="font-semibold text-[#0F172A] dark:text-white">
                {mode === "cloud" ? "Generate with Gemini" : "Sign in to Rewrite"}
              </span>{" "}
              to create 3 grounded XYZ options for your first bullet.
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <ShimmerButton
            size="sm"
            onClick={handleApply}
            disabled={!activeRewrite || applied}
            className="h-9 rounded-lg px-5"
          >
            {applied ? "Applied" : "Apply"}
          </ShimmerButton>
        </div>
      </div>

      {/* Actionable Fixes returned by Gemini ATS Match */}
      {atsFeedback?.fixes && atsFeedback.fixes.length > 0 && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-card dark:border-zinc-800 dark:bg-card">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
            Actionable ATS Suggestions
          </h3>
          <ul className="mt-3 space-y-2.5">
            {atsFeedback.fixes.map((fix, idx) => (
              <li
                key={idx}
                className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs dark:border-amber-900/60 dark:bg-amber-950/30"
              >
                <p className="font-bold text-amber-900 dark:text-amber-300">
                  {fix.section}: {fix.issue}
                </p>
                <p className="mt-0.5 text-amber-800 dark:text-amber-200">
                  {fix.suggestion}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

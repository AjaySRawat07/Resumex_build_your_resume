"use client";

import { CheckCircle2, CircleAlert, CircleDashed, Sparkles } from "lucide-react";
import { ScoreDial } from "@/components/shared/ScoreDial";
import { Card } from "@/components/ui/card";
import { Disclosure } from "@/components/ui/disclosure";
import type { ProfileScoreResult } from "@/lib/profile-score";

interface ProfileScoreCardProps {
  score: ProfileScoreResult;
  originalScore: ProfileScoreResult;
  onEvidenceConfirm: (checkId: string, confirmed: boolean) => void;
}

export function ProfileScoreCard({
  score,
  originalScore,
  onEvidenceConfirm,
}: ProfileScoreCardProps) {
  const totalDelta =
    score.totalScore !== null && originalScore.totalScore !== null
      ? score.totalScore - originalScore.totalScore
      : null;

  return (
    <Card className="overflow-hidden" elevation="2">
      <div className="profile-score-banner flex items-center gap-4 px-5 py-5 text-white sm:px-6 sm:py-6">
        {score.totalScore !== null ? (
          <ScoreDial score={score.totalScore} compact />
        ) : (
          <div
            aria-label="Partial review — complete or confirm skipped sections for a total score"
            className="grid size-[68px] shrink-0 place-items-center rounded-full border-4 border-[#425785] text-center text-xs font-bold leading-tight text-blue-100 lg:size-20"
          >
            <span>Partial</span>
          </div>
        )}
        <div className="min-w-0">
          <h2 className="text-[20px] font-bold tracking-tight text-white">
            Resumix profile score
          </h2>
          {score.totalScore !== null ? (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-blue-100">
              <span className="tabular-nums">
                Original{" "}
                {originalScore.totalScore !== null
                  ? `${originalScore.totalScore}/100`
                  : "partial"}
              </span>
              {totalDelta !== null && totalDelta !== 0 && (
                <span
                  className={
                    totalDelta > 0
                      ? "rounded-full bg-[#d6fa70] px-2 py-0.5 text-xs font-bold text-[#101d37] tabular-nums"
                      : "rounded-full bg-white/15 px-2 py-0.5 text-xs font-bold text-white tabular-nums"
                  }
                >
                  {totalDelta > 0 ? `+${totalDelta}` : totalDelta}
                </span>
              )}
            </p>
          ) : (
            <p className="mt-1 text-xs leading-5 text-blue-100">
              Total appears once every section is supplied or marked missing on your profile.
            </p>
          )}
        </div>
      </div>

      <div className="space-y-4 p-5 sm:space-y-5 sm:p-6">
        {score.areas.map((area, idx) => {
          const origArea = originalScore.areas[idx];
          const areaDelta =
            area.status !== "skipped" &&
            origArea &&
            origArea.status !== "skipped"
              ? area.earned - origArea.earned
              : 0;
          const pct =
            area.status === "skipped" || area.possible === 0
              ? 0
              : Math.round((area.earned / area.possible) * 100);

          return (
            <div key={area.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm font-semibold">
                <span className="min-w-0 wrap-anywhere text-ink">
                  {area.label}
                </span>
                <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                  {areaDelta !== 0 && (
                    <span
                      className={
                        areaDelta > 0
                          ? "text-xs font-bold text-signal"
                          : "text-xs font-bold text-danger"
                      }
                    >
                      {areaDelta > 0 ? `+${areaDelta}` : areaDelta}
                    </span>
                  )}
                  {area.status === "skipped" ? (
                    <span className="text-xs font-semibold text-ink-muted">
                      Skipped · Unrated
                    </span>
                  ) : (
                    <strong className="text-ink">
                      {area.earned} / {area.possible}
                    </strong>
                  )}
                </div>
              </div>
              <div
                className="mt-2 h-2 rounded-full bg-surface-subtle"
                aria-hidden="true"
              >
                <div
                  className={
                    area.status === "skipped"
                      ? "h-full rounded-full bg-hairline"
                      : "h-full rounded-full bg-accent-ink transition-[width] duration-200"
                  }
                  style={{ width: `${pct}%` }}
                />
              </div>
              {area.status === "empty" && area.writingPrompt && (
                <p className="mt-2 rounded-lg bg-surface-subtle px-3 py-2 text-xs leading-5 text-ink-muted">
                  <strong className="text-ink">Writing prompt:</strong>{" "}
                  {area.writingPrompt}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {score.jobKeywordSuggestions.length > 0 && (
        <div className="border-t border-hairline px-5 py-4 sm:px-6">
          <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
            <Sparkles size={14} className="text-accent-ink" aria-hidden />
            Job wording ideas (separate from score)
          </div>
          <p className="mt-1 text-xs leading-5 text-ink-muted">
            Only mention terms you genuinely have hands-on experience with:
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {score.jobKeywordSuggestions.map((term) => (
              <span
                key={term}
                className="rounded-md bg-accent-tint px-2.5 py-1 text-xs font-bold text-accent-ink"
              >
                {term}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-hairline">
        <Disclosure title="How scoring works">
          <div className="space-y-4">
            <p className="text-xs leading-5 text-ink-muted">
              {score.disclaimer} Rules version{" "}
              <span className="font-mono">{score.version}</span> · Each passing
              check earns 5 points.
            </p>
            {score.areas.map((area) => (
              <div key={area.key} className="space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-hairline pb-1 text-xs font-bold text-ink">
                  <span>{area.label}</span>
                  <span className="tabular-nums text-ink-muted">
                    {area.status === "skipped"
                      ? "Unrated"
                      : `${area.earned} / ${area.possible}`}
                  </span>
                </div>
                <ul className="space-y-2">
                  {area.checks.map((check) => (
                    <li
                      key={check.id}
                      className="rounded-lg bg-surface-subtle/60 p-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="flex items-start gap-1.5 font-semibold text-ink">
                          {area.status === "skipped" ? (
                            <CircleDashed
                              size={14}
                              className="mt-0.5 shrink-0 text-ink-muted"
                              aria-hidden
                            />
                          ) : check.passed ? (
                            <CheckCircle2
                              size={14}
                              className="mt-0.5 shrink-0 text-signal"
                              aria-hidden
                            />
                          ) : (
                            <CircleAlert
                              size={14}
                              className="mt-0.5 shrink-0 text-warn"
                              aria-hidden
                            />
                          )}
                          <span>{check.label}</span>
                        </span>
                        <span className="shrink-0 font-bold tabular-nums text-ink-muted">
                          {area.status === "skipped"
                            ? "—"
                            : `+${check.points}/${check.maxPoints}`}
                        </span>
                      </div>
                      <p className="mt-1 pl-5 leading-5 text-ink-muted">
                        {check.reason}
                      </p>
                      {check.subjective && area.status === "rated" && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 pl-5">
                          <button
                            type="button"
                            onClick={() => onEvidenceConfirm(check.id, true)}
                            aria-pressed={check.evidenceOverride === true}
                            className="min-h-11 rounded-lg border border-hairline bg-surface px-3 text-xs font-bold text-ink transition-colors hover:border-accent-ink"
                          >
                            Confirm evidence
                          </button>
                          <button
                            type="button"
                            onClick={() => onEvidenceConfirm(check.id, false)}
                            aria-pressed={check.evidenceOverride === false}
                            className="min-h-11 rounded-lg border border-hairline bg-surface px-3 text-xs font-bold text-ink-muted transition-colors hover:border-danger hover:text-danger"
                          >
                            Needs clearer proof
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Disclosure>
      </div>
    </Card>
  );
}

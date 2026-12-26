"use client";

import { CheckCircle2, CircleDashed, FileCheck2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { JobCoverageSummary } from "@/lib/profile-job";

export function ProfileJobCoverageCard({
  coverage,
}: {
  coverage: JobCoverageSummary;
}) {
  const totalItems =
    coverage.requiredMatches.length +
    coverage.preferredMatches.length +
    coverage.contextMatches.length;

  if (totalItems === 0) return null;

  return (
    <Card className="p-5 sm:p-6" elevation="1">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[18px] font-bold tracking-tight text-ink">
            Job requirement coverage
          </h2>
          <p className="mt-0.5 text-xs leading-5 text-ink-muted">
            Counted separately from your 0–100 Resumix profile score. Repeating a
            skill adds no extra coverage.
          </p>
        </div>
        {coverage.showDefinitiveRatio ? (
          <Badge variant="secondary" className="tabular-nums">
            {coverage.supportedRequiredCount} of {coverage.confirmedRequiredCount}{" "}
            required supported
          </Badge>
        ) : (
          <Badge variant="outline" className="tabular-nums">
            {coverage.provisionalSupportedCount} matched (provisional)
          </Badge>
        )}
      </div>

      {coverage.reasonWithheld && (
        <p className="mt-2.5 rounded-lg bg-surface-subtle/60 px-3 py-2 text-xs leading-5 text-ink-muted">
          {coverage.reasonWithheld}
        </p>
      )}

      {coverage.requiredMatches.length > 0 && (
        <div className="mt-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-ink-muted">
            Required criteria
          </h3>
          <ul className="space-y-2">
            {coverage.requiredMatches.map((match) => (
              <li
                key={match.requirement.id}
                className="rounded-xl border border-hairline bg-surface-subtle/40 p-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex items-start gap-1.5 font-bold text-ink">
                    {match.status === "supported" ? (
                      <CheckCircle2
                        size={15}
                        className="mt-0.5 shrink-0 text-signal"
                        aria-hidden
                      />
                    ) : match.status === "resume_only" ? (
                      <FileCheck2
                        size={15}
                        className="mt-0.5 shrink-0 text-accent-ink"
                        aria-hidden
                      />
                    ) : (
                      <CircleDashed
                        size={15}
                        className="mt-0.5 shrink-0 text-ink-muted"
                        aria-hidden
                      />
                    )}
                    <span>{match.requirement.label}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-ink-muted">
                    {match.status === "supported"
                      ? "Visible on profile"
                      : match.status === "resume_only"
                        ? "In saved resume only"
                        : "Not shown yet"}
                  </span>
                </div>
                {match.supportingPhrase && (
                  <p className="mt-1 pl-5 leading-5 text-ink-muted">
                    <strong className="text-ink">Supporting phrase:</strong> “
                    {match.supportingPhrase}”
                  </p>
                )}
                {match.status === "resume_only" && match.resumeSupportPhrase && (
                  <p className="mt-1 pl-5 leading-5 text-accent-ink">
                    Found in your selected resume (“{match.resumeSupportPhrase}”)
                    — consider adding this confirmed fact to your profile.
                  </p>
                )}
                {match.status === "unmatched" && (
                  <p className="mt-1 pl-5 leading-5 text-ink-muted">
                    Not visible in the supplied profile text yet. Add an example if
                    you have hands-on experience.
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {coverage.preferredMatches.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-hairline pt-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-ink-muted">
            Preferred (optional)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {coverage.preferredMatches.map((m) => (
              <span
                key={m.requirement.id}
                className={
                  m.status === "supported"
                    ? "rounded-md bg-signal-tint px-2.5 py-1 text-xs font-bold text-signal"
                    : "rounded-md bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink-muted"
                }
              >
                {m.requirement.label}
                {m.status === "supported" ? " ✓" : ""}
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

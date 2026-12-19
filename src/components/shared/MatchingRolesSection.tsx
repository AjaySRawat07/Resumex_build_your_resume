"use client";

import { useState } from "react";
import { Briefcase, ExternalLink, Lock } from "lucide-react";
import { cn } from "cn";
import type { RecommendedRole } from "@/server/ai/role-matcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface MatchingRolesSectionProps {
  roles: readonly RecommendedRole[];
  isSignedIn: boolean;
  unlockedRoleIds?: ReadonlySet<string>;
  evaluatingRoleId?: string | null;
  disabled?: boolean;
  onEvaluateRole: (role: RecommendedRole) => void;
}

const PREVIEW_CHAR_LIMIT = 112;

function SemiCircleGauge({
  score,
  locked,
  roleTitle,
}: {
  score: number;
  locked: boolean;
  roleTitle: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 44;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  const strokeColor =
    clamped >= 80
      ? "var(--signal)"
      : clamped >= 65
        ? "#D97706"
        : "var(--accent-ink)";

  return (
    <div
      className="relative mx-auto flex h-[78px] w-[124px] items-end justify-center"
      aria-label={
        locked
          ? `${roleTitle} match score locked. Sign in or run role evaluation to view.`
          : `${roleTitle} estimated match score ${clamped} percent`
      }
    >
      <div
        className={cn(
          "relative flex h-full w-full items-end justify-center transition-[filter,opacity] duration-300",
          locked && "select-none opacity-80 blur-[5px]"
        )}
        aria-hidden={locked ? "true" : undefined}
      >
        <svg
          viewBox="0 0 120 72"
          className="h-[72px] w-[120px] overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M 16 60 A 44 44 0 0 1 104 60"
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            strokeLinecap="round"
            className="text-hairline"
          />
          <path
            d="M 16 60 A 44 44 0 0 1 104 60"
            fill="none"
            stroke={strokeColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="absolute bottom-1 font-mono text-lg font-bold tabular-nums text-ink">
          {clamped}%
        </span>
      </div>

      {locked && (
        <span
          className="absolute right-2 top-1 flex h-8 w-8 items-center justify-center rounded-full border border-accent-ink/25 bg-surface text-accent-ink shadow-e1"
          aria-hidden="true"
        >
          <Lock className="h-3.5 w-3.5" />
        </span>
      )}
    </div>
  );
}

export function MatchingRolesSection({
  roles,
  isSignedIn,
  unlockedRoleIds,
  evaluatingRoleId = null,
  disabled = false,
  onEvaluateRole,
}: MatchingRolesSectionProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  if (roles.length === 0) return null;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="matching-roles"
      aria-labelledby="matching-roles-heading"
      className="mt-12 rounded-xl border border-hairline bg-surface-subtle/60 px-5 py-10 sm:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-accent-ink/20 bg-accent-tint text-accent-ink shadow-e0">
          <Briefcase className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2
          id="matching-roles-heading"
          className="mt-4 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          Other Roles That Match Your Experience
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          These estimates reflect skill overlap. Evaluate your resume against a
          sample job description for a full ATS score.
          {!isSignedIn && " Each evaluation uses one free review."}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {roles.map((role) => {
          const isExpanded = Boolean(expandedIds[role.id]);
          const isLong = role.summary.length > PREVIEW_CHAR_LIMIT;
          const previewText =
            isExpanded || !isLong
              ? role.summary
              : role.summary
                  .slice(0, PREVIEW_CHAR_LIMIT)
                  .replace(/\s+\S*$/, "") + "...";
          const isLocked = !isSignedIn && !unlockedRoleIds?.has(role.id);
          const isEvaluating = evaluatingRoleId === role.id;

          return (
            <Card
              key={role.id}
              elevation="1"
              className="flex flex-col justify-between bg-surface p-5 text-center"
            >
              <div>
                <SemiCircleGauge
                  score={role.matchScore}
                  locked={isLocked}
                  roleTitle={role.title}
                />

                <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-ink">
                  {role.title}
                </h3>

                <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                  {previewText}
                </p>

                {isLong && (
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpand(role.id)}
                    className="mt-1.5 inline-block cursor-pointer text-xs font-semibold text-accent-ink hover:underline"
                  >
                    {isExpanded ? "show less" : "more..."}
                  </button>
                )}

                {isExpanded && role.matchedSkills.length > 0 && (
                  <div className="mt-3 flex flex-wrap justify-center gap-1">
                    {role.matchedSkills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="secondary"
                        className="text-[11px]"
                      >
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={isEvaluating}
                  disabled={disabled && !isEvaluating}
                  onClick={() => onEvaluateRole(role)}
                  className="h-auto min-h-9 w-full whitespace-normal border-accent-ink/35 px-3 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-tint hover:text-accent-ink"
                >
                  <span>Get Resume Score and Evaluation</span>
                  {!isEvaluating && (
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

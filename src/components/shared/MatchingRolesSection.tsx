"use client";

import { ArrowRight, BriefcaseBusiness, Lock } from "lucide-react";
import type { RecommendedRole } from "@/server/ai/role-matcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Disclosure } from "@/components/ui/disclosure";

interface MatchingRolesSectionProps {
  roles: readonly RecommendedRole[];
  isSignedIn: boolean;
  unlockedRoleIds?: ReadonlySet<string>;
  disabled?: boolean;
  onEvaluateRole?: (role: RecommendedRole) => void;
}

export function MatchingRolesSection({
  roles,
  isSignedIn,
  unlockedRoleIds,
  disabled,
  onEvaluateRole,
}: MatchingRolesSectionProps) {
  if (!roles.length) return null;

  return (
    <Card>
      <Disclosure title="Other matching roles" icon={BriefcaseBusiness}>
        <p className="text-ink-muted">
          Estimated skill overlap with sample jobs.
          {!isSignedIn && onEvaluateRole && " Each check uses one free review."}
        </p>
        <ul className="mt-4 divide-y divide-hairline">
          {roles.map((role) => {
            const locked = !!onEvaluateRole && !isSignedIn && !unlockedRoleIds?.has(role.id);
            return (
              <li key={role.id} className="space-y-3 py-4 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base">{role.title}</h3>
                  {locked ? (
                    <Lock
                      size={16}
                      aria-label={role.title + " match score locked"}
                      className="shrink-0 text-ink-muted"
                    />
                  ) : (
                    <strong className="text-accent-ink">{role.matchScore}%</strong>
                  )}
                </div>
                <p className="leading-relaxed text-ink-muted">{role.summary}</p>
                <div className="flex flex-wrap gap-1.5">
                  {role.matchedSkills.map((skill) => (
                    <Badge
                      key={skill}
                      variant="secondary"
                      className="max-w-full whitespace-normal"
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
                {onEvaluateRole && (
                  <Button
                    variant="outline"
                    disabled={disabled}
                    onClick={() => onEvaluateRole(role)}
                  >
                    Check this role <span className="sr-only">{role.title}</span>
                    <ArrowRight />
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Disclosure>
    </Card>
  );
}

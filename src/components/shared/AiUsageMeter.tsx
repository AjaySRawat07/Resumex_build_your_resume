"use client";
import { authenticatedFetch } from "@/lib/access";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "cn";

interface UsagePayload {
  isGuest: boolean;
  limit: number;
  used: number;
  remaining: number;
}

interface AiUsageMeterProps {
  compact?: boolean;
  refreshKey?: number;
  className?: string;
}

export function AiUsageMeter({ refreshKey = 0, className, compact }: AiUsageMeterProps) {
  const [usage, setUsage] = useState<UsagePayload | null>(null);

  useEffect(() => {
    let active = true;
    authenticatedFetch("/api/ai/usage", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: UsagePayload | null) => {
        if (active && data) setUsage(data);
      })
      .catch(() => {
        // Ignore transient meter fetch failures
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (!usage) return null;

  const pctRemaining =
    usage.limit > 0 ? Math.round((usage.remaining / usage.limit) * 100) : 0;
  const isLow = !usage.isGuest && usage.remaining <= 3;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 rounded-md border border-hairline bg-surface px-3 py-2 text-xs shadow-e0",
        isLow && "border-warn/40 bg-warn-tint",
        className
      )}
    >
      <div className="flex items-center gap-2">
        <Sparkles
          className={cn(
            "h-3.5 w-3.5 shrink-0",
            isLow ? "text-warn" : "text-accent-ink"
          )}
          aria-hidden="true"
        />
        <span className="font-medium text-ink">
          {usage.isGuest ? (
            <>Sign in for {usage.limit} free AI actions per day</>
          ) : usage.remaining === 0 ? (
            <>Daily free AI limit reached ({usage.limit}/{usage.limit} used)</>
          ) : (
            <>
              <strong className="font-mono tabular-nums">
                {usage.remaining}
              </strong>{" "}
              free AI {usage.remaining === 1 ? "action" : "actions"} left today
            </>
          )}
        </span>
      </div>

      {!compact && !usage.isGuest && (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-subtle">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-300",
                usage.remaining === 0
                  ? "bg-danger"
                  : isLow
                    ? "bg-warn"
                    : "bg-accent-ink"
              )}
              style={{ width: `${pctRemaining}%` }}
            />
          </div>
          <span className="font-mono text-[11px] tabular-nums text-ink-muted">
            {usage.used}/{usage.limit}
          </span>
        </div>
      )}
    </div>
  );
}

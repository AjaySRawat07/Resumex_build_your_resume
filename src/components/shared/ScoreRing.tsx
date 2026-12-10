"use client";

import { cn } from "cn";
import { NumberTicker } from "@/components/motion/NumberTicker";

export interface ScoreRingProps {
  score: number | null;
  label?: string;
  size?: "sm" | "lg";
  className?: string;
}

export function ScoreRing({
  score,
  label = "Strong match",
  size = "lg",
  className,
}: ScoreRingProps) {
  if (score === null) {
    if (size === "sm") {
      return (
        <div
          className={cn(
            "inline-flex items-center gap-2 rounded-md border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted shadow-e0",
            className
          )}
        >
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full border border-hairline bg-surface-subtle"
          />
          <span>Not scored yet</span>
        </div>
      );
    }

    return (
      <div
        className={cn(
          "relative inline-flex h-32 w-32 flex-col items-center justify-center rounded-full border-4 border-dashed border-hairline bg-canvas/60 text-center",
          className
        )}
      >
        <span className="font-mono text-2xl font-bold text-ink-muted">--</span>
        <span className="mt-0.5 text-[11px] font-medium text-ink-muted">
          Not scored yet
        </span>
      </div>
    );
  }

  const clamped = Math.max(0, Math.min(100, score));
  const tone =
    clamped >= 85 ? "signal" : clamped >= 70 ? "warn" : "danger";
  const strokeVar =
    tone === "signal"
      ? "var(--signal)"
      : tone === "warn"
        ? "var(--warn)"
        : "var(--danger)";

  const badgeToneClasses =
    tone === "signal"
      ? "border-signal/25 bg-signal-tint text-signal"
      : tone === "warn"
        ? "border-warn/25 bg-warn-tint text-warn"
        : "border-danger/25 bg-danger-tint text-danger";

  if (size === "sm") {
    const r = 10;
    const circ = 2 * Math.PI * r;
    const offset = circ - (clamped / 100) * circ;

    return (
      <div
        className={cn(
          "inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5",
          badgeToneClasses,
          className
        )}
      >
        <svg className="h-5 w-5 -rotate-90" viewBox="0 0 24 24" aria-hidden="true">
          <circle
            cx="12"
            cy="12"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.2}
            strokeWidth="2.5"
          />
          <circle
            cx="12"
            cy="12"
            r={r}
            fill="none"
            stroke={strokeVar}
            strokeWidth="2.5"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        </svg>
        <span className="text-xs font-semibold text-ink">
          ATS Match:{" "}
          <NumberTicker
            value={clamped}
            suffix="%"
            duration={0.5}
            delay={0}
            className={cn(
              "font-mono font-bold",
              tone === "signal"
                ? "text-signal"
                : tone === "warn"
                  ? "text-warn"
                  : "text-danger"
            )}
          />
        </span>
      </div>
    );
  }

  const r = 52;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      role="img"
      aria-label={`ATS score ${clamped} out of 100, ${label}`}
    >
      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="var(--hairline)"
          strokeWidth="8"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={strokeVar}
          strokeWidth="8"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="flex items-baseline gap-0.5 text-ink">
          <NumberTicker
            value={clamped}
            className="text-3xl font-extrabold tracking-tight"
          />
          <span className="font-mono text-xs font-medium text-ink-muted">/100</span>
        </div>
        <span
          className={cn(
            "mt-0.5 text-[11px] font-semibold",
            tone === "signal"
              ? "text-signal"
              : tone === "warn"
                ? "text-warn"
                : "text-danger"
          )}
        >
          {label}
        </span>
      </div>
    </div>
  );
}

"use client";

import { cn } from "cn";
import { NumberTicker } from "@/components/motion/NumberTicker";

interface CircularScoreProps {
  score: number;
  label?: string;
  size?: "sm" | "lg";
  className?: string;
}

export function CircularScore({
  score,
  label = "Strong Match",
  size = "lg",
  className,
}: CircularScoreProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const strokeColor =
    clamped >= 85 ? "#10B981" : clamped >= 70 ? "#F59E0B" : "#E11D48";

  if (size === "sm") {
    const r = 10;
    const circ = 2 * Math.PI * r;
    const offset = circ - (clamped / 100) * circ;

    return (
      <div
        className={cn(
          "inline-flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/90 px-3 py-1.5 dark:border-emerald-900/60 dark:bg-emerald-950/50",
          className
        )}
      >
        <svg className="h-6 w-6 -rotate-90" viewBox="0 0 24 24" aria-hidden="true">
          <circle
            cx="12"
            cy="12"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="text-emerald-200 dark:text-emerald-900"
          />
          <circle
            cx="12"
            cy="12"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <span className="text-xs font-semibold text-foreground">
          ATS Match:{" "}
          <NumberTicker
            value={clamped}
            suffix="%"
            duration={0.5}
            delay={0}
            className="font-mono font-bold text-[#10B981]"
          />
        </span>
      </div>
    );
  }

  const r = 52;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-muted"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="flex items-baseline gap-0.5 text-foreground">
          <NumberTicker value={clamped} className="text-3xl font-extrabold tracking-tight" />
          <span className="font-mono text-sm font-medium text-muted-foreground">/100</span>
        </div>
        <span
          className="mt-0.5 text-[11px] font-semibold"
          style={{ color: strokeColor }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}

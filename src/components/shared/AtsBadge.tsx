import { cn } from "cn";

interface AtsBadgeProps {
  score: number;
  label?: string;
  className?: string;
}

export function AtsBadge({
  score,
  label = "ATS match",
  className,
}: AtsBadgeProps) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score)));
  const toneClass =
    safeScore >= 85
      ? "border-signal/25 bg-signal-tint text-signal"
      : safeScore >= 70
        ? "border-warn/25 bg-warn-tint text-warn"
        : "border-danger/25 bg-danger-tint text-danger";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border px-2.5 py-0.5 font-mono text-xs font-semibold",
        toneClass,
        className
      )}
    >
      <span>{safeScore}%</span>
      <span className="font-sans font-medium">{label}</span>
    </span>
  );
}

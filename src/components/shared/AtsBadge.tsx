import { cn } from "cn";

interface AtsBadgeProps {
  score: number;
  label?: string;
  className?: string;
}

export function AtsBadge({ score, label = "ATS Match", className }: AtsBadgeProps) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score)));
  const toneClass =
    safeScore >= 85
      ? "bg-[#10B981] shadow-[0_4px_12px_-2px_rgba(16,185,129,0.4)]"
      : safeScore >= 70
        ? "bg-[#F59E0B] shadow-[0_4px_12px_-2px_rgba(245,158,11,0.4)]"
        : "bg-[#E11D48] shadow-[0_4px_12px_-2px_rgba(225,29,72,0.4)]";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-semibold text-white shadow-sm",
        toneClass,
        className
      )}
    >
      <span>{safeScore}%</span>
      <span className="font-sans font-medium">{label}</span>
    </span>
  );
}

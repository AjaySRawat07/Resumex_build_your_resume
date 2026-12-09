import type { ReactNode } from "react";
import { cn } from "cn";

interface SubtleGridBackgroundProps {
  children?: ReactNode;
  variant?: "grid" | "dots";
  className?: string;
}

export function SubtleGridBackground({
  children,
  variant = "dots",
  className,
}: SubtleGridBackgroundProps) {
  return (
    <div className={cn("relative overflow-hidden bg-background", className)}>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0",
          variant === "dots"
            ? "bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:20px_20px]"
            : "bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#27272a_1px,transparent_1px),linear-gradient(to_bottom,#27272a_1px,transparent_1px)] [background-size:36px_36px]"
        )}
        style={{
          opacity: 0.55,
          maskImage:
            "radial-gradient(ellipse 75% 65% at 50% 35%, black 30%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 65% at 50% 35%, black 30%, transparent 100%)",
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

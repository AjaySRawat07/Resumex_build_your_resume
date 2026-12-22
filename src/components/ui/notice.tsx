import { AlertTriangle, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  const Icon = error ? AlertTriangle : Info;
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-xl border p-3 text-sm leading-relaxed",
        error
          ? "border-danger/30 bg-danger-tint text-danger"
          : "border-accent-ink/25 bg-accent-tint text-ink"
      )}
    >
      <Icon className="mt-0.5 shrink-0" size={18} aria-hidden />
      <div className="min-w-0 [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

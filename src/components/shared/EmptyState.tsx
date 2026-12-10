import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-hairline bg-surface px-6 py-10 text-center shadow-e0",
        className
      )}
    >
      {Icon && (
        <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-lg border border-hairline bg-canvas text-accent-ink">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display text-lg font-semibold tracking-tight text-ink">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
        {description}
      </p>
      {action && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
        </div>
      )}
    </div>
  );
}

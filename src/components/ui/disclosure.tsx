import type { ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

export function Disclosure({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <details className="group/details">
      <summary className="flex min-h-14 items-center gap-2.5 px-5 py-4 text-sm font-bold sm:px-6">
        {Icon && <Icon size={18} aria-hidden />}
        {title}
        <ChevronDown
          aria-hidden
          size={17}
          className="ml-auto transition-transform group-open/details:rotate-180"
        />
      </summary>
      <div className="px-5 pb-5 text-sm sm:px-6">{children}</div>
    </details>
  );
}

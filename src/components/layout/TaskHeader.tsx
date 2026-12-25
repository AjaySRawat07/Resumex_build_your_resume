import type { ReactNode } from "react";
import { Brand, SkipLink } from "./Brand";
import { ThemeToggle } from "./ThemeToggle";

export function TaskHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="border-b border-hairline bg-surface print:hidden">
      <SkipLink />
      <div className="mx-auto flex h-16 w-[92%] max-w-[1216px] items-center justify-between gap-2 sm:h-[76px]">
        <Brand />
        <div className="flex items-center gap-1 sm:gap-3">
          {children}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

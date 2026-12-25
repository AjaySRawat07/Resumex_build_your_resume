import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { TaskHeader } from "@/components/layout/TaskHeader";
import { Waves } from "./Waves";

type Props = {
  icon: LucideIcon;
  title: string;
  message: string;
  pending?: boolean;
  children?: ReactNode;
};

export function TaskState({ icon: Icon, title, message, pending, children }: Props) {
  return (
    <div className="studio flex min-h-dvh flex-col bg-canvas">
      <TaskHeader />
      <main id="main-content" tabIndex={-1} className="mx-auto grid w-full max-w-xl flex-1 place-items-center px-4 py-8 sm:pb-20">
        <div className="w-full min-w-0 overflow-hidden rounded-3xl border border-hairline bg-surface text-center shadow-e2">
          <div className="relative h-20 overflow-hidden bg-[#234ced] sm:h-24" aria-hidden>
            <Waves sparkle={false} />
          </div>
          <div className="relative -mt-10 px-5 pb-7 sm:px-10 sm:pb-10">
            <div role={pending ? "status" : "alert"}>
              <span className="mx-auto grid size-20 place-items-center rounded-3xl border-[5px] border-surface bg-[var(--navy)] text-[var(--highlight)] shadow-e1">
                <Icon
                  aria-hidden
                  size={32}
                  className={pending ? "motion-safe:animate-spin" : ""}
                />
              </span>
              <h1 className="mt-5 text-[28px] text-balance sm:text-[34px]">{title}</h1>
              <p className="mt-3 text-sm leading-relaxed text-balance wrap-anywhere text-ink-muted sm:text-base">
                {message}
              </p>
            </div>
            {children && (
              <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row sm:flex-wrap">
                {children}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

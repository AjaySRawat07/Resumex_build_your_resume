import { Loader2 } from "lucide-react";
import { ResumixLogoMark } from "@/components/layout/Brand";

export function LoadingStatus({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      className="studio grid min-h-dvh place-content-center justify-items-center gap-5 bg-canvas"
    >
      <span className="grid size-16 place-items-center rounded-2xl border border-hairline bg-surface shadow-e2">
        <ResumixLogoMark />
      </span>
      <span className="flex items-center gap-2 text-sm font-bold">
        <Loader2 size={18} className="text-accent-ink motion-safe:animate-spin" aria-hidden />
        {label}
      </span>
    </div>
  );
}

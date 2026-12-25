import { CircleHelp } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { checks } from "@/lib/scorecard";

export function CheckGuide({ mobile = false }: { mobile?: boolean }) {
  return (
    <Dialog>
      <DialogTrigger className="flex min-h-11 items-center gap-3 text-left text-sm font-bold hover:text-accent-ink max-lg:min-h-12 max-lg:rounded-xl max-lg:px-3 max-lg:hover:bg-surface-subtle">
        {mobile && <CircleHelp size={18} aria-hidden />}
        How it works
      </DialogTrigger>
      <DialogContent className="studio max-h-[88dvh] overflow-y-auto">
        <DialogTitle>How the resume check works</DialogTitle>
        <DialogDescription>
          Upload a PDF or paste text. Add a job description for a targeted score. Each scan
          checks six areas.
        </DialogDescription>
        <ul className="divide-y divide-hairline">
          {checks.map(([key, name, weight]) => (
            <li key={key} className="flex justify-between gap-3 py-2">
              {name}
              <strong>{weight}%</strong>
            </li>
          ))}
        </ul>
        <p>
          With AI feedback, rules contribute 60% and AI contributes 40%. Otherwise, only the
          rules count.
        </p>
      </DialogContent>
    </Dialog>
  );
}

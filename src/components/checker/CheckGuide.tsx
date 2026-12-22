import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { checks } from "@/lib/scorecard";

export function CheckGuide() {
  return (
    <Dialog>
      <DialogTrigger className="min-h-11 text-sm font-bold hover:text-accent-ink">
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

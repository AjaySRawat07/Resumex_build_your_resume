import { Plus } from "lucide-react";
import type { LiveKeywordSummary } from "@/lib/keyword-highlight";
import { Button } from "@/components/ui/button";

interface Props {
  keywords: LiveKeywordSummary;
  addSkill: (word: string) => void;
  addJob: () => void;
}

export function KeywordLegend({ keywords, addSkill, addJob }: Props) {
  const { matched, missing, hasJobDescription } = keywords;
  return (
    <section
      aria-label="Live keyword highlights legend"
      className="mx-auto mb-4 max-w-[800px] space-y-2 rounded-xl border border-hairline bg-surface p-3 text-sm shadow-e1 print:hidden"
    >
      {hasJobDescription ? (
        <>
          <p className="font-bold">
            {matched.length} matched · {missing.length} missing
          </p>
          {matched.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {matched.map((word) => (
                <span
                  key={word}
                  className="rounded-lg bg-signal-tint px-2 py-1 text-xs font-semibold wrap-anywhere text-signal"
                >
                  {word}
                </span>
              ))}
            </div>
          )}
          {missing.length > 0 && (
            <>
              <p className="text-xs text-ink-muted">Add only skills you use.</p>
              <div className="flex flex-wrap gap-1.5">
                {missing.map((word) => (
                  <Button
                    variant="outline"
                    key={word}
                    onClick={() => addSkill(word)}
                    className="h-auto max-w-full px-2.5 py-1.5 wrap-anywhere whitespace-normal text-accent-ink"
                    aria-label={`Add ${word} to Skills`}
                  >
                    {word} <Plus aria-hidden />
                  </Button>
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>Compare keywords with a target job.</p>
          <Button variant="outline" onClick={addJob}>
            Add job description
          </Button>
        </div>
      )}
    </section>
  );
}

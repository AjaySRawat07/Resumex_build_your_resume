import { ChartNoAxesCombined, ListChecks, ScanSearch, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { AtsReportState } from "./report";

type Suggestion = { icon: LucideIcon; title: string; body: string; keywords?: string[] };

function getSuggestions(report: AtsReportState) {
  const suggestions: Suggestion[] = report.isLiveScan
    ? report.actionableFixes.map((body, index) => ({
      icon: index === 0 ? ChartNoAxesCombined : ListChecks,
      title: "",
      body,
    }))
    : [
      {
        icon: ChartNoAxesCombined,
        title: "Show the impact of your work",
        body: "Add a measurable result to your earlier role. How much time did the team save?",
      },
      {
        icon: ListChecks,
        title: "Use familiar section names",
        body: "Keep standard headings such as Experience, Skills and Education.",
      },
    ];
  if (report.missingKeywords.length)
    suggestions.splice(1, 0, {
      icon: ScanSearch,
      title: "Check missing keywords",
      body: "Include these terms only if they match your experience.",
      keywords: report.missingKeywords,
    });
  return suggestions;
}

export function Suggestions({ report }: { report: AtsReportState }) {
  const items = getSuggestions(report);
  return (
    <Card className="px-5 pt-5 sm:px-7 sm:pt-7">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-5">
        <h2 className="text-xl sm:text-2xl">
          {items.length ? "What to fix first" : "No fixes suggested"}
        </h2>
        {!!items.length && (
          <span className="text-[13px] text-ink-muted">
            {items.length} {items.length === 1 ? "suggestion" : "suggestions"}
          </span>
        )}
      </div>
      {items.map(({ icon: Icon, title, body, keywords }, index) => (
        <div
          key={index}
          className="flex items-start gap-3 border-t border-hairline py-5 sm:gap-4"
        >
          <span
            className={
              "grid size-9 shrink-0 place-items-center rounded-xl sm:size-10 " +
              (keywords
                ? "bg-warn-tint text-warn"
                : index === 0
                  ? "bg-accent-tint text-accent-ink"
                  : "bg-signal-tint text-signal")
            }
          >
            <Icon size={20} aria-hidden />
          </span>
          <div className="min-w-0 pt-1">
            {title && <h3 className="mb-1.5 text-base sm:text-[17px]">{title}</h3>}
            <p className={title ? "text-sm leading-relaxed text-ink-muted" : "leading-relaxed"}>
              {body}
            </p>
            {keywords && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {keywords.map((term) => (
                  <span
                    key={term}
                    className="rounded-md bg-accent-tint px-2.5 py-1 text-xs font-bold text-accent-ink"
                  >
                    {term}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </Card>
  );
}

import { ScoreDial } from "@/components/shared/ScoreDial";
import { ScoreBreakdown } from "@/components/shared/ScanProgress";
import { Card } from "@/components/ui/card";
import { Disclosure } from "@/components/ui/disclosure";
import type { AtsReportState } from "./report";

export function ScoreSummary({ report }: { report: AtsReportState }) {
  const metrics = [
    { name: "Keyword match", value: report.keywordMatch },
    { name: "ATS formatting", value: report.atsFormatting },
    { name: "Quantified impact", value: report.quantifiedImpact },
  ];
  const score = report.overallScore;
  return (
    <Card className="overflow-hidden">
      <div className="score-banner flex items-center gap-5 px-5 py-4 text-white sm:p-7">
        <ScoreDial score={score} />
        <div>
          <span className="text-sm text-blue-100">ATS score out of 100</span>
          <h2 className="mt-1 text-[22px] xl:text-2xl">{report.verdictLabel}</h2>
        </div>
      </div>
      <div className="space-y-4 p-5 sm:space-y-6 sm:p-7">
        {metrics.map(({ name, value }) => (
          <div key={name}>
            <div className="grade-row flex justify-between text-sm font-semibold">
              <span>{name}</span>
              <strong className="tabular-nums">{value}%</strong>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-surface-subtle sm:h-[7px]">
              <div
                className="h-full rounded-full bg-accent-ink"
                style={{ width: value + "%" }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-hairline">
        <Disclosure title="How scoring works">
          {report.breakdown ? (
            <ScoreBreakdown report={report} embedded />
          ) : (
            <p className="text-ink-muted">
              This sample illustrates the report. A live check shows all six rule scores and any
              AI contribution. The three bars are separate indicators.
            </p>
          )}
        </Disclosure>
      </div>
    </Card>
  );
}

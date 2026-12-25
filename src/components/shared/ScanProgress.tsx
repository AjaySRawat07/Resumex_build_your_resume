import { Check, ChevronDown, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { checks, RULE_WEIGHT, ruleValues, type ScoreDetails } from "@/lib/scorecard";

export function ScanProgress({
  preliminary,
  compact = false,
  onCancel,
}: {
  preliminary?: ScoreDetails;
  onCancel?: () => void;
  compact?: boolean;
}) {
  const scores = preliminary && ruleValues(preliminary.breakdown);
  const stage = compact
    ? "Checking your resume against this job"
    : scores
      ? "Reviewing your experience with AI"
      : "Reading your resume";
  const list = (
    <div className="bg-[#091743] p-5 text-white sm:p-7">
      <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-sky-300">
        {compact ? stage : "What we check"}
      </p>
      <ol className={compact ? "space-y-4" : "space-y-3 sm:space-y-4"}>
        {checks.map(([key, name, weight, hint], i) => (
          <li key={key} className="flex items-start gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sky-400/15 text-xs font-semibold text-sky-300">
              {scores ? <Check size={16} /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 font-semibold">
                {name}
                <span className="shrink-0 font-mono text-sky-200">
                  {scores ? scores[key] + "/100" : weight + "%"}
                </span>
              </div>
              <p
                className={
                  compact
                    ? "mt-0.5 text-xs leading-5 text-blue-100"
                    : "mt-0.5 hidden text-xs leading-5 text-blue-100 sm:block"
                }
              >
                {hint}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {scores && (
        <p className="mt-4 text-xs text-sky-200">
          Preliminary scores can change once we identify individual sections.
        </p>
      )}
    </div>
  );
  if (compact)
    return (
      <div role="status" className="overflow-hidden rounded-xl">
        {list}
      </div>
    );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel?.();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="studio max-h-[92dvh] gap-0 overflow-y-auto rounded-[20px] border-0 bg-[#091743] p-0 sm:max-w-4xl md:grid-cols-[2fr_3fr]"
      >
        <div className="flex flex-col justify-center gap-3 bg-gradient-to-br from-[#234ced] to-[#11234a] p-5 text-white sm:p-9">
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white">
            <Loader2 className="size-4 animate-spin" />
            Step {scores ? 2 : 1} of 2
          </span>
          <DialogTitle className="text-2xl font-bold text-white sm:text-4xl">
            Checking your resume
          </DialogTitle>
          <DialogDescription role="status" className="text-base leading-relaxed text-blue-100">
            {stage}…
          </DialogDescription>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 w-fit cursor-pointer rounded-md border border-white/30 px-4 text-sm font-semibold text-white hover:bg-white/10"
          >
            Cancel scan
          </button>
        </div>
        {list}
      </DialogContent>
    </Dialog>
  );
}

export function ScoreBreakdown({
  report,
  embedded = false,
}: {
  embedded?: boolean;
  report: Partial<ScoreDetails> & { matchedKeywords?: string[] };
}) {
  const { breakdown, deterministicScore, semanticScore, matchedKeywords } = report;
  if (!breakdown || deterministicScore === undefined) return null;
  const scores = ruleValues(breakdown);
  const content = (
    <>
      <p className="mb-3 font-medium">
        {semanticScore === undefined ? (
          "Only the rules below contributed to your score."
        ) : (
          <>
            <strong>
              Rules {deterministicScore} × {RULE_WEIGHT}% + AI {semanticScore} ×{" "}
              {100 - RULE_WEIGHT}%
            </strong>
            <span className="mt-1 block text-sm text-ink-muted">
              AI reviews {report.targeted === false ? "general readiness" : "job fit"} and how
              clearly you describe results.
            </span>
          </>
        )}
      </p>
      <div className="flex justify-between gap-2 text-xs font-semibold text-ink-muted">
        <span>Rule</span>
        <span>Score × weight</span>
      </div>
      <ul className="mt-1 divide-y divide-hairline">
        {checks.map(([key, name, weight, hint]) => (
          <li key={key}>
            <details className="group/rule">
              <summary className="flex min-h-11 items-center gap-2 rounded-md py-2 font-semibold">
                <ChevronDown
                  size={15}
                  aria-hidden
                  className="shrink-0 text-ink-muted group-open/rule:rotate-180"
                />
                <span>{name}</span>
                <span className="ml-auto shrink-0 font-mono text-xs">
                  {scores[key]} × {weight}%
                </span>
              </summary>
              <p className="pb-3 pl-6 leading-relaxed text-ink-muted">
                {hint}{" "}
                {key === "keywordMatch" && "Without usable job terms this defaults to 55/100."}
                {key === "impactScore" &&
                  `Metrics scored ${scores.quantifiedBullets}/100 and verbs scored ${scores.actionVerbs}/100.`}
              </p>
            </details>
          </li>
        ))}
      </ul>
      <div className="flex justify-between gap-2 rounded-xl bg-accent-tint p-3 font-bold text-accent-ink">
        <span>Weighted score</span>
        <span>{deterministicScore}/100</span>
      </div>
      <p className="my-3 text-[13px] leading-5 text-ink-muted">
        We add the weighted scores and round to the nearest point. This estimates resume quality
        and cannot predict a hiring decision.
      </p>
      <p className="mb-2 text-[13px] leading-5 text-ink-muted">
        Formatting combines sections (35%), readability (35%), contact details (15%) and length
        (15%). {semanticScore !== undefined && "Each summary metric includes 40% AI review."}
      </p>
      {!!matchedKeywords?.length && (
        <p className="wrap-anywhere text-xs leading-5">
          <strong>Matched terms</strong> · {matchedKeywords.join(", ")}
        </p>
      )}
    </>
  );
  if (embedded) return content;
  return (
    <details className="my-4 rounded-lg border border-hairline p-3 text-sm">
      <summary className="cursor-pointer font-semibold text-ink">
        How your score was calculated
      </summary>
      {content}
    </details>
  );
}

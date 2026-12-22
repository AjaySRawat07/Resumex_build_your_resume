"use client";

import { useRef, useState } from "react";
import { FileText } from "lucide-react";
import { Allowance, CheckForm, ScanAlert, type Draft } from "@/components/checker/CheckForm";
import { ScoreSummary } from "@/components/checker/ScoreSummary";
import { Suggestions } from "@/components/checker/Suggestions";
import { ReportActions } from "@/components/checker/ReportActions";
import { useResumeScan } from "@/components/checker/use-resume-scan";
import { sample } from "@/components/checker/report";
import { MatchingRolesSection } from "@/components/shared/MatchingRolesSection";
import { ScanProgress } from "@/components/shared/ScanProgress";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { Notice } from "@/components/ui/notice";
import { ATS_CHECKER_SAMPLE_PREVIEW } from "@/config/sample-data";
import type { RecommendedRole } from "@/server/ai/role-matcher";
import "@/components/checker/checker.css";

export default function AtsCheckerPage() {
  const main = useRef<HTMLElement>(null);
  const [draft, setDraft] = useState<Draft>({ mode: "pdf", file: null, text: "", job: "" });
  const {
    session,
    scan,
    busy,
    preliminary,
    cancel,
    error,
    setError,
    result,
    setResult,
    unlocked,
  } = useResumeScan();
  const remaining = session.authenticated ? undefined : session.guestAllowance?.remaining;
  const live = result?.report.isLiveScan;
  const trigger = useRef<HTMLElement | null>(null);

  function focusPage() {
    requestAnimationFrame(() => {
      main.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }

  async function run(role?: RecommendedRole) {
    const source = draft.mode === "pdf" ? draft.file : draft.text;
    if (!source || (typeof source === "string" && source.trim().length < 40))
      return setError({
        code: "RESUME_TOO_SHORT",
        message: "Paste at least 40 characters of resume text.",
      });
    trigger.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const success = await scan(source, draft.job, role);
    if (success && role) setDraft({ ...draft, job: role.targetJobDescription });
    if (success) focusPage();
    else
      requestAnimationFrame(() => {
        const alert = main.current?.querySelector('[role="alert"]');
        if (alert) alert.scrollIntoView({ block: "center" });
        else trigger.current?.focus();
      });
  }

  function backToForm() {
    setError(undefined);
    setResult(undefined);
    focusPage();
  }
  const actions = result && (
    <ReportActions
      result={result}
      job={draft.job}
      signedIn={session.authenticated}
      onBack={backToForm}
    />
  );
  const filename = draft.mode === "text" ? "Pasted resume" : draft.file?.name;
  return (
    <main ref={main} tabIndex={-1} className="checker focus:outline-none">
      {busy && <ScanProgress preliminary={preliminary} onCancel={cancel} />}
      {!result ? (
        <CheckForm
          draft={draft}
          remaining={remaining}
          error={error}
          onError={setError}
          update={(change) => {
            setError(undefined);
            setDraft({ ...draft, ...change });
          }}
          onScan={() => void run()}
          onSample={() => {
            setError(undefined);
            setResult(sample);
            focusPage();
          }}
        />
      ) : (
        <div
          id="scan-report"
          className="relative mx-auto w-[92%] max-w-[1096px] space-y-5 [overflow-wrap:anywhere] sm:space-y-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-[29px] sm:text-[38px]">Resume report</h1>
                {!live && (
                  <span className="rounded-lg bg-accent-tint px-2.5 py-1 text-xs font-bold text-accent-ink">
                    Sample
                  </span>
                )}
                {live && <Allowance remaining={remaining} />}
              </div>
              <p className="mt-2 flex items-center gap-2 text-[13px] text-ink-muted">
                <FileText size={15} className="shrink-0" aria-hidden />
                {live ? filename : ATS_CHECKER_SAMPLE_PREVIEW.sampleFileName}
              </p>
            </div>
            {live && actions}
          </div>
          {error && <ScanAlert error={error} />}
          {result.warning && <Notice>{result.warning}</Notice>}
          <div className="grid items-start gap-5 md:grid-cols-[minmax(305px,35%)_1fr] lg:gap-6">
            <ScoreSummary report={result.report} />
            <div className="min-w-0 space-y-5">
              <Suggestions report={result.report} />
              {!live && <div className="grid md:absolute md:top-2 md:right-0">{actions}</div>}
              <MatchingRolesSection
                roles={result.roles}
                isSignedIn={session.authenticated}
                unlockedRoleIds={unlocked}
                disabled={busy}
                onEvaluateRole={live ? run : undefined}
              />
              {live && session.authenticated && (
                <div className="text-center">
                  <AiFeedback area="Resume scan" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

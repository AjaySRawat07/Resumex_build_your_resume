"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { AtsXrayReport } from "@/lib/ats-xray-analyzer";
import type { EditorTabMode } from "@/components/editor/types";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

interface Props {
  report: AtsXrayReport | null;
  loading: boolean;
  error: string | null;
  isStale: boolean;
  onRescan: () => void;
  onJumpToTab: (tab: EditorTabMode) => void;
}

export function AtsXrayPreviewPanel({
  report,
  loading,
  error,
  isStale,
  onRescan,
  onJumpToTab,
}: Props) {
  return (
    <section
      aria-label="PDF reading order"
      className="min-h-0 flex-1 overflow-auto overscroll-contain p-3 sm:p-5 print:hidden"
    >
      <div className="mx-auto max-w-[800px] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg">
            <FileSearch size={20} aria-hidden className="text-accent-ink" /> PDF text
          </h2>
          <Button variant="outline" onClick={onRescan} disabled={loading}>
            <RefreshCw /> {error ? "Retry" : "Refresh"}
          </Button>
        </div>
        {loading ? (
          <p
            role="status"
            className="flex items-center justify-center gap-2 py-12 text-sm font-semibold"
          >
            <Loader2
              className="text-accent-ink motion-safe:animate-spin"
              size={18}
              aria-hidden
            />
            Checking reading order…
          </p>
        ) : error ? (
          <Notice error>{error}</Notice>
        ) : (
          report && (
            <>
              {isStale && <Notice>Your draft changed. Refresh to check the latest PDF.</Notice>}
              {report.warnings.length > 0 ? (
                <details className="group/issues rounded-2xl border border-warn/25 bg-warn-tint text-sm">
                  <summary className="flex min-h-12 items-center gap-2 px-4 py-2 font-bold text-warn">
                    <AlertTriangle aria-hidden size={17} />
                    {report.warnings.length} reading{" "}
                    {report.warnings.length === 1 ? "issue" : "issues"}
                    <ChevronDown
                      className="ml-auto group-open/issues:rotate-180"
                      size={17}
                      aria-hidden
                    />
                  </summary>
                  <ul className="px-4">
                    {report.warnings.map((warning) => (
                      <li
                        key={warning.id}
                        className="space-y-2 border-t border-warn/20 py-4 wrap-anywhere"
                      >
                        <h3>{warning.title}</h3>
                        <p className="leading-relaxed">{warning.detail}</p>
                        <Button
                          variant="outline"
                          onClick={() => onJumpToTab(warning.targetTab)}
                        >
                          {warning.actionLabel} <ArrowUpRight />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : (
                <p
                  role="status"
                  className="flex items-center gap-2 rounded-xl bg-signal-tint p-4 text-sm font-bold text-signal"
                >
                  <CheckCircle2 size={18} aria-hidden /> No reading issues detected
                </p>
              )}
              <div className="overflow-hidden rounded-2xl border border-hairline bg-surface shadow-e1">
                <p className="border-b border-hairline px-4 py-3 text-xs font-semibold text-ink-muted">
                  {report.pageCount} {report.pageCount === 1 ? "page" : "pages"} ·{" "}
                  {report.charCount.toLocaleString()} characters
                  {report.minFontSize != null && ` · Smallest type ${report.minFontSize} pt`}
                </p>
                <pre
                  data-testid="ats-xray-extracted-text"
                  className="p-4 font-mono text-[13px] leading-6 wrap-anywhere whitespace-pre-wrap sm:p-5"
                >
                  {report.extractedText || "No readable text found in this PDF."}
                </pre>
              </div>
            </>
          )
        )}
      </div>
    </section>
  );
}

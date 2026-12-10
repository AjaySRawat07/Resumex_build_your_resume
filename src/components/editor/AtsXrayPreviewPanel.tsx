"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileSearch,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { AtsXrayReport } from "@/lib/ats-xray-analyzer";
import type { EditorTabMode } from "@/components/editor/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AtsXrayPreviewPanelProps {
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
}: AtsXrayPreviewPanelProps) {
  return (
    <div
      role="region"
      aria-label="ATS X-Ray plain-text PDF reader"
      className="mx-auto max-w-[560px] space-y-4 print:hidden"
    >
      <Card elevation="2">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
          <div className="flex items-center gap-2">
            <FileSearch
              className="h-4 w-4 text-accent-ink"
              aria-hidden="true"
            />
            <CardTitle className="text-sm">
              What a text extractor reads
            </CardTitle>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            loading={loading}
            onClick={onRescan}
          >
            {!loading && (
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
            )}
            {isStale ? "Re-scan updated PDF" : "Re-scan PDF"}
          </Button>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <p className="rounded-md border border-hairline bg-canvas px-3 py-2 text-[11px] leading-relaxed text-ink-muted">
            Extracted directly from your generated vector PDF in stream reading
            order using <span className="font-mono font-medium">pdf.js</span>.
            Checks reading order, contact visibility, glyph integrity, and font
            size — does not simulate any proprietary ATS product.
          </p>

          {loading ? (
            <div
              role="status"
              className="flex flex-col items-center justify-center gap-2.5 py-12 text-center"
            >
              <Loader2
                className="h-6 w-6 animate-spin text-accent-ink"
                aria-hidden="true"
              />
              <p className="text-xs font-medium text-ink">
                Generating real PDF &amp; inspecting text order...
              </p>
              <p className="text-[11px] text-ink-muted">
                Lazy-loading pdf.js extractor on demand.
              </p>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/25 bg-danger-tint p-3.5 text-xs text-danger"
            >
              <span>{error}</span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={onRescan}
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : report ? (
            <>
              {/* Summary Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-hairline bg-canvas px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  {report.passed ? (
                    <>
                      <CheckCircle2
                        className="h-4 w-4 text-signal"
                        aria-hidden="true"
                      />
                      <Badge variant="pass">ATS-safe plain-text read</Badge>
                    </>
                  ) : (
                    <>
                      <AlertTriangle
                        className="h-4 w-4 text-warn"
                        aria-hidden="true"
                      />
                      <Badge variant="warn">
                        {report.warnings.length} parsing warning
                        {report.warnings.length === 1 ? "" : "s"}
                      </Badge>
                    </>
                  )}
                  {isStale && (
                    <Badge variant="secondary">Draft edited since scan</Badge>
                  )}
                </div>

                <span className="font-mono text-[11px] text-ink-muted">
                  {report.pageCount}p · {report.charCount} chars · min{" "}
                  {report.minFontSize ?? "n/a"}pt
                </span>
              </div>

              {/* Actionable Diagnostic Warnings */}
              {report.warnings.length > 0 && (
                <ul className="space-y-2.5">
                  {report.warnings.map((w) => (
                    <li
                      key={w.id}
                      className="flex flex-col gap-2 rounded-md border border-warn/30 bg-warn-tint p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-ink">{w.title}</p>
                        <p className="text-[11px] leading-relaxed text-ink-muted">
                          {w.detail}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => onJumpToTab(w.targetTab)}
                        className="shrink-0 bg-surface"
                      >
                        {w.actionLabel}
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}

              {/* Extracted Plain Text Stream */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">
                    Extracted plain text (reading order)
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    {report.extractedText.split("\n").length} lines
                  </span>
                </div>
                <pre
                  data-testid="ats-xray-extracted-text"
                  className="max-h-[540px] overflow-auto whitespace-pre-wrap break-words rounded-md border border-hairline bg-canvas p-3.5 font-mono text-[11px] leading-relaxed text-ink"
                >
                  {report.extractedText || "(No extractable text found in PDF)"}
                </pre>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <p className="text-xs text-ink-muted">
                Click Re-scan PDF to inspect the plain-text stream.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRescan}
              >
                Scan PDF now
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

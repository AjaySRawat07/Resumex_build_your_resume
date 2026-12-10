"use client";

import { useEffect, useRef, useState } from "react";
import { Check, RefreshCw, RotateCcw, Sparkles, Square, X } from "lucide-react";
import { toast } from "sonner";
import { streamAiText } from "@/lib/ai-stream-client";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import type { SectionFormBaseProps } from "@/components/editor/sections/helpers";
import { AiUsageMeter } from "@/components/shared/AiUsageMeter";
import { WordDiffView } from "@/components/shared/WordDiffView";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export function SummaryForm({
  mode,
  data,
  targetRole,
  jobDescription,
  onChange,
}: SectionFormBaseProps) {
  const abortRef = useRef<AbortController | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [streamedSummary, setStreamedSummary] = useState("");
  const [streamError, setStreamError] = useState<string | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<string | null>(null);
  const [usageRefreshKey, setUsageRefreshKey] = useState(0);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const handleStreamSummary = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStreaming(true);
    setStreamError(null);
    setStreamedSummary("");

    const result = await streamAiText(
      {
        feature: "summary",
        resumeData: data,
        targetRole: targetRole || data.personalInfo.role || "Software Engineer",
        jobDescription: jobDescription || undefined,
      },
      {
        signal: controller.signal,
        onChunk: (accumulated) => setStreamedSummary(accumulated),
      }
    );

    setStreaming(false);
    setUsageRefreshKey((k) => k + 1);

    if (!result.ok) {
      setStreamError(result.error);
      toast.error("Could not generate summary", { description: result.error });
      return;
    }

    if (result.aborted) {
      toast.info("Stopped streaming summary");
    }
  };

  const handleAccept = () => {
    const clean = streamedSummary.trim();
    if (!clean) return;
    setUndoSnapshot(data.summary);
    onChange({ ...data, summary: clean });
    setStreamedSummary("");
    toast.success("Summary updated", {
      description: "Click Undo to restore your previous summary anytime.",
    });
  };

  const handleUndo = () => {
    if (undoSnapshot === null) return;
    onChange({ ...data, summary: undoSnapshot });
    setUndoSnapshot(null);
    toast.info("Restored previous summary");
  };

  return (
    <div className="space-y-4">
      <AiUsageMeter refreshKey={usageRefreshKey} />

      <Card elevation="1">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
          <CardTitle>Professional summary</CardTitle>

          <div className="flex items-center gap-2">
            {undoSnapshot !== null && (
              <Button variant="ghost" size="sm" onClick={handleUndo}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Undo
              </Button>
            )}

            {mode === "cloud" ? (
              streaming ? (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => abortRef.current?.abort()}
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop
                </Button>
              ) : (
                <Button
                  variant="accent"
                  size="sm"
                  onClick={() => void handleStreamSummary()}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Stream AI summary
                </Button>
              )
            ) : (
              <GuestActionGate>
                <Button variant="accent" size="sm">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Stream AI summary
                </Button>
              </GuestActionGate>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <Textarea
            label="Summary copy"
            rows={5}
            value={data.summary}
            onChange={(e) => onChange({ ...data, summary: e.target.value })}
            placeholder="Write 2–3 focused sentences highlighting domain experience, core tools, and measurable outcomes..."
            hint="Keep it concise (40–65 words) so recruiters can scan it in seconds."
          />

          {streamError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-md border border-danger/25 bg-danger-tint px-3 py-2 text-xs text-danger"
            >
              <span>{streamError}</span>
              <Button
                variant="outline"
                size="xs"
                onClick={() => void handleStreamSummary()}
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </Button>
            </div>
          )}

          {streamedSummary && (
            <div className="space-y-3 rounded-md border border-signal/25 bg-canvas p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-signal">
                  {streaming
                    ? "Streaming grounded summary..."
                    : "Review before/after diff"}
                </p>
              </div>
              <WordDiffView before={data.summary} after={streamedSummary} />
              <div className="flex flex-wrap items-center justify-end gap-2">
                {!streaming && (
                  <>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => void handleStreamSummary()}
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Retry
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setStreamedSummary("")}
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                      Reject
                    </Button>
                  </>
                )}
                <Button
                  variant="default"
                  size="xs"
                  disabled={streaming || !streamedSummary.trim()}
                  onClick={handleAccept}
                >
                  <Check className="h-3 w-3" aria-hidden="true" />
                  Accept
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

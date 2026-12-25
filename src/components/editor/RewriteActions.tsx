"use client";

import { useEffect, useRef, useState } from "react";
import { Check, RefreshCw, RotateCcw, Sparkles, Square, Target } from "lucide-react";
import { streamAiText, type AiStreamPayload } from "@/lib/ai-stream-client";
import { WordDiffView } from "@/components/shared/WordDiffView";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { SegmentPicker } from "@/components/ui/segment-picker";
import { GuestActionGate } from "./GuestActionGate";
import { QuantifyItDialog } from "./QuantifyItDialog";

type Bullet = Extract<AiStreamPayload, { feature: "bullet" }>;
type Summary = Extract<AiStreamPayload, { feature: "summary" }>;

interface Props {
  mode: "guest" | "cloud";
  request: Omit<Bullet, "tone"> | Summary;
  onApply: (text: string) => void;
  onUsage: () => void;
}

const tones = [
  { value: "impact", label: "Impact" },
  { value: "concise", label: "Concise" },
  { value: "leadership", label: "Leadership" },
] as const;

export function RewriteActions({ mode, request, onApply, onUsage }: Props) {
  const bullet = request.feature === "bullet";
  const original = bullet ? request.bullet : request.resumeData.summary;
  const [tone, setTone] = useState<Bullet["tone"]>("impact");
  const [quantify, setQuantify] = useState(false);
  const [undo, setUndo] = useState<{ before: string; after: string }>();
  const [review, setReview] = useState<{ before: string; after: string }>();
  const [error, setError] = useState("");
  const [writing, setWriting] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const actions = useRef<HTMLDivElement>(null);

  useEffect(
    () => () => {
      controller.current?.abort();
      controller.current = null;
    },
    []
  );

  if (mode === "guest") {
    return (
      <GuestActionGate>
        <Button className="w-full">
          <Sparkles /> Save to use AI
        </Button>
      </GuestActionGate>
    );
  }

  // Keep keyboard focus in this group as the available actions change.
  function focusActions() {
    if (actions.current?.contains(document.activeElement)) actions.current.focus();
  }

  async function generate() {
    if (writing) return;
    focusActions();
    const abort = new AbortController();
    controller.current = abort;
    setWriting(true);
    setError("");
    setReview(undefined);
    const result = await streamAiText(bullet ? { ...request, tone } : request, {
      signal: abort.signal,
      onChunk: (text) =>
        setReview({
          before: original,
          after: bullet ? text.replace(/^[-•*]\s*/, "") : text,
        }),
    });
    if (controller.current !== abort) return;
    controller.current = null;
    focusActions();
    setWriting(false);
    onUsage();
    if (abort.signal.aborted || !result.ok || result.aborted || !result.text.trim()) {
      setReview(undefined);
      if (abort.signal.aborted) return;
      if (!result.ok) setError(result.error);
      else if (!result.aborted) setError("No suggestion returned. Please try again.");
    }
  }

  function apply(text: string) {
    focusActions();
    setUndo({ before: original, after: text });
    onApply(text);
    setReview(undefined);
  }

  const changed = review && review.before !== original;
  return (
    <div
      ref={actions}
      role="group"
      aria-label="AI writing tools"
      tabIndex={-1}
      className="space-y-3 rounded-xl"
    >
      {error && <Notice error>{error}</Notice>}
      {writing || review ? (
        <>
          <p role="status" className="text-sm font-bold">
            {writing
              ? "Writing a suggestion…"
              : changed
                ? "The original text changed. Try again to update the suggestion."
                : "Review changes"}
          </p>
          {review && !changed && (
            <WordDiffView
              before={review.before}
              after={review.after}
              className="bg-canvas text-sm"
            />
          )}
          {writing ? (
            <Button
              variant="outline"
              onClick={() => {
                focusActions();
                controller.current?.abort();
              }}
            >
              <Square /> Stop
            </Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="ghost" onClick={generate}>
                <RefreshCw /> Retry
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  focusActions();
                  setReview(undefined);
                }}
              >
                Discard
              </Button>
              {review && !changed && (
                <Button
                  size="sm"
                  className="ml-auto"
                  disabled={!review.after.trim()}
                  onClick={() => apply(review.after.trim())}
                >
                  <Check /> Apply
                </Button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          {bullet && (
            <SegmentPicker
              label="Writing tone"
              value={tone}
              options={tones}
              onChange={setTone}
            />
          )}
          <div className="flex flex-wrap gap-2">
            <Button className="grow" onClick={generate}>
              <Sparkles /> {error ? "Retry" : bullet ? "Rewrite bullet" : "Draft summary"}
            </Button>
            {bullet && (
              <Button variant="outline" className="grow" onClick={() => setQuantify(true)}>
                <Target /> Add metrics
              </Button>
            )}
          </div>
          {undo?.after === original && (
            <div className="flex items-center justify-between gap-2 border-t border-hairline pt-1">
              <span role="status" className="flex items-center gap-1.5 text-sm font-semibold text-signal">
                <Check size={16} aria-hidden /> {bullet ? "Bullet updated" : "Summary updated"}
              </span>
              <Button
                variant="ghost"
                onClick={() => {
                  focusActions();
                  onApply(undo.before);
                  setUndo(undefined);
                }}
              >
                <RotateCcw /> Undo
              </Button>
            </div>
          )}
        </>
      )}
      {bullet && (
        <QuantifyItDialog
          open={quantify}
          onOpenChange={setQuantify}
          originalBullet={original}
          role={request.role}
          jobDescription={request.jobDescription ?? ""}
          onApplyBullet={(text) => {
            apply(text);
            onUsage();
          }}
        />
      )}
    </div>
  );
}

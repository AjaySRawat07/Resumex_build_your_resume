"use client";

import { useState } from "react";
import {
  Check,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import {
  askQuantifyQuestionsAction,
  writeQuantifiedBulletAction,
} from "@/actions/ai";
import type {
  QuantifyAnswerItem,
  QuantifyQuestion,
} from "@/server/ai/quantify-it";
import { AiUsageMeter } from "@/components/shared/AiUsageMeter";
import { WordDiffView } from "@/components/shared/WordDiffView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const DIMENSION_LABELS: Record<QuantifyQuestion["dimension"], string> = {
  scale: "Scale",
  before_after: "Before & after",
  tools: "Tools",
  result: "Outcome",
};

interface QuantifyItDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  originalBullet: string;
  role: string;
  jobDescription?: string;
  onApplyBullet: (newBullet: string) => void;
}

export function QuantifyItDialog({
  open,
  onOpenChange,
  originalBullet,
  role,
  jobDescription,
  onApplyBullet,
}: QuantifyItDialogProps) {
  const [step, setStep] = useState<
    "idle" | "loading-q" | "answering" | "writing" | "result"
  >("idle");
  const [questions, setQuestions] = useState<QuantifyQuestion[]>([]);
  const [answersMap, setAnswersMap] = useState<Record<string, string>>({});
  const [submittedAnswers, setSubmittedAnswers] = useState<
    QuantifyAnswerItem[]
  >([]);
  const [rewrittenBullet, setRewrittenBullet] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usageRefreshKey, setUsageRefreshKey] = useState(0);

  const loadQuestions = async () => {
    const cleanBullet = originalBullet.trim();
    if (!cleanBullet) {
      setErrorMsg("Write a draft bullet first before opening Quantify-It.");
      return;
    }

    setStep("loading-q");
    setErrorMsg(null);
    setRewrittenBullet("");

    const res = await askQuantifyQuestionsAction({
      bullet: cleanBullet,
      role: role || "Software Engineer",
      jobDescription: jobDescription || undefined,
    });
    setUsageRefreshKey((k) => k + 1);

    if (!res.ok) {
      setErrorMsg(res.error);
      setStep("idle");
      return;
    }

    setQuestions(res.questions);
    const initial: Record<string, string> = {};
    for (const q of res.questions) {
      initial[q.id] = "";
    }
    setAnswersMap(initial);
    setStep("answering");
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setStep("idle");
      setErrorMsg(null);
      setRewrittenBullet("");
    }
    onOpenChange(nextOpen);
  };

  const handleGenerateRewrite = async () => {
    const payloadAnswers: QuantifyAnswerItem[] = questions.map((q) => ({
      questionId: q.id,
      dimension: q.dimension,
      question: q.prompt,
      answer: (answersMap[q.id] ?? "").trim() || "I don't know",
    }));

    setSubmittedAnswers(payloadAnswers);
    setStep("writing");
    setErrorMsg(null);

    const res = await writeQuantifiedBulletAction({
      bullet: originalBullet.trim(),
      role: role || "Software Engineer",
      answers: payloadAnswers,
      jobDescription: jobDescription || undefined,
    });
    setUsageRefreshKey((k) => k + 1);

    if (!res.ok) {
      setErrorMsg(res.error);
      setStep("answering");
      return;
    }

    setRewrittenBullet(res.bullet);
    setStep("result");
  };

  const handleAccept = () => {
    if (!rewrittenBullet.trim()) return;
    onApplyBullet(rewrittenBullet.trim());
    toast.success("Applied verified Quantify-It bullet", {
      description: "Press Ctrl+Z anytime to undo.",
    });
    handleOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100vw-24px)] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-4 w-4 text-accent-ink" aria-hidden="true" />
            Quantify-It
          </DialogTitle>
          <DialogDescription>
            Answer 2–3 quick questions with your real numbers. Resumix writes
            one crisp bullet and deterministically rejects any unverified
            number.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <AiUsageMeter refreshKey={usageRefreshKey} />

          {/* Original Bullet Context */}
          <div className="rounded-md border border-hairline bg-canvas p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              Original bullet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink">
              {originalBullet.trim() || "No bullet text provided."}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger/25 bg-danger-tint px-3 py-2 text-xs text-danger"
            >
              <span>{errorMsg}</span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() =>
                  step === "answering"
                    ? void handleGenerateRewrite()
                    : void loadQuestions()
                }
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </Button>
            </div>
          )}

          {step === "idle" && (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-hairline bg-canvas px-4 py-8 text-center">
              <p className="max-w-md text-xs leading-relaxed text-ink-muted">
                We&apos;ll ask 2–3 focused questions about scale, before/after
                outcomes, or tools. Saying{" "}
                <span className="font-semibold text-ink">
                  &ldquo;I don&apos;t know&rdquo;
                </span>{" "}
                will never invent fake numbers.
              </p>
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={!originalBullet.trim()}
                onClick={() => void loadQuestions()}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Ask quantifying questions
              </Button>
            </div>
          )}

          {step === "loading-q" && (
            <div
              role="status"
              className="flex items-center justify-center gap-2.5 rounded-lg border border-hairline bg-canvas py-10 text-xs text-ink-muted"
            >
              <Loader2
                className="h-4 w-4 animate-spin text-accent-ink"
                aria-hidden="true"
              />
              Drafting targeted follow-up questions...
            </div>
          )}

          {(step === "answering" || step === "writing") && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleGenerateRewrite();
              }}
              className="space-y-3.5"
            >
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="space-y-1.5 rounded-md border border-hairline bg-surface p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {DIMENSION_LABELS[q.dimension]}
                    </Badge>
                    <button
                      type="button"
                      disabled={step === "writing"}
                      onClick={() =>
                        setAnswersMap((prev) => ({
                          ...prev,
                          [q.id]: "I don't know",
                        }))
                      }
                      className="cursor-pointer text-[11px] font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline disabled:opacity-50"
                    >
                      I don&apos;t know
                    </button>
                  </div>
                  <Input
                    label={q.prompt}
                    value={answersMap[q.id] ?? ""}
                    disabled={step === "writing"}
                    placeholder={q.placeholder}
                    onChange={(e) =>
                      setAnswersMap((prev) => ({
                        ...prev,
                        [q.id]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}

              <DialogFooter className="gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={step === "writing"}
                  onClick={() => handleOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  loading={step === "writing"}
                >
                  {step !== "writing" && (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {step === "writing"
                    ? "Writing & verifying numbers..."
                    : "Write quantified bullet"}
                </Button>
              </DialogFooter>
            </form>
          )}

          {step === "result" && (
            <div className="space-y-4">
              {/* Side-by-side Answers + Verified Result */}
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                <div className="space-y-2 rounded-md border border-hairline bg-canvas p-3">
                  <p className="text-xs font-semibold text-ink">
                    Your answers (source of truth)
                  </p>
                  <ul className="space-y-2">
                    {submittedAnswers.map((ans) => (
                      <li
                        key={ans.questionId}
                        className="rounded-sm border border-hairline bg-surface p-2 text-xs"
                      >
                        <p className="font-medium text-ink-muted">
                          {ans.question}
                        </p>
                        <p className="mt-0.5 font-semibold text-ink">
                          {ans.answer}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5 rounded-md border border-signal/30 bg-canvas p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-signal">
                      Verified bullet
                    </p>
                    <Badge variant="pass" className="text-[10px]">
                      Zero unverified numbers
                    </Badge>
                  </div>

                  <p className="rounded-sm border border-hairline bg-surface p-2.5 text-xs font-medium leading-relaxed text-ink">
                    • {rewrittenBullet}
                  </p>

                  <WordDiffView
                    before={originalBullet}
                    after={rewrittenBullet}
                  />
                </div>
              </div>

              <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setStep("answering")}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit answers
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenChange(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="accent"
                    size="sm"
                    onClick={handleAccept}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Accept bullet
                  </Button>
                </div>
              </DialogFooter>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

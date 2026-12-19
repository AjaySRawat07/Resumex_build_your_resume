"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCheck,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  describeCopilotOperation,
  MAX_COPILOT_TURNS,
  type CopilotOperation,
} from "@/lib/copilot-ops";
import { streamCopilotResponse } from "@/lib/copilot-stream-client";
import type { CopilotHistoryTurn } from "@/server/ai/copilot-prompts";
import type { ResumeData, ResumeDesignConfig } from "@/types/resume";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import { AiUsageMeter } from "@/components/shared/AiUsageMeter";
import { WordDiffView } from "@/components/shared/WordDiffView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { Textarea } from "@/components/ui/textarea";

const STARTER_COMMANDS = [
  "Shorten my summary",
  "Move Skills above Education",
  "Switch to compact spacing",
  "Hide Projects section",
] as const;

interface ProposalOperationItem {
  id: string;
  operation: CopilotOperation;
  status: "pending" | "accepted" | "rejected";
}

interface CopilotMessageEntry {
  id: string;
  command: string;
  explanation: string;
  fingerprint: string;
  operations: ProposalOperationItem[];
  rejectedGuardrailCount: number;
  streaming: boolean;
  error: string | null;
}

interface CopilotPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "cloud" | "guest";
  data: ResumeData;
  designConfig: ResumeDesignConfig;
  accentColor: string;
  jobDescription: string;
  currentFingerprint: string;
  onApplyOperation: (op: CopilotOperation) => void;
  onApplyAllOperations: (ops: CopilotOperation[]) => void;
}

export function CopilotPanel({
  open,
  onOpenChange,
  mode,
  data,
  designConfig,
  accentColor,
  jobDescription,
  currentFingerprint,
  onApplyOperation,
  onApplyAllOperations,
}: CopilotPanelProps) {
  const [commandInput, setCommandInput] = useState("");
  const [entries, setEntries] = useState<CopilotMessageEntry[]>([]);
  const [streamingEntryId, setStreamingEntryId] = useState<string | null>(null);
  const [usageRefreshKey, setUsageRefreshKey] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const entrySeqRef = useRef(0);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const turnCount = entries.length;
  const turnLimitReached = turnCount >= MAX_COPILOT_TURNS;
  const isStreaming = streamingEntryId !== null;

  const buildHistory = (): CopilotHistoryTurn[] => {
    const turns: CopilotHistoryTurn[] = [];
    for (const entry of entries.slice(-6)) {
      turns.push({ role: "user", text: entry.command });
      if (entry.explanation) {
        turns.push({ role: "assistant", text: entry.explanation });
      }
    }
    return turns;
  };

  const handleRunCommand = async (rawCommand: string) => {
    const command = rawCommand.trim();
    if (command.length < 2 || isStreaming) return;
    if (turnLimitReached) {
      toast.error(
        `Conversation limit (${MAX_COPILOT_TURNS} turns) reached. Start a new chat to continue.`
      );
      return;
    }

    entrySeqRef.current += 1;
    const entryId = `copilot-${entrySeqRef.current}`;
    const snapshotFingerprint = currentFingerprint;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setCommandInput("");
    setStreamingEntryId(entryId);
    setEntries((prev) => [
      ...prev,
      {
        id: entryId,
        command,
        explanation: "",
        fingerprint: snapshotFingerprint,
        operations: [],
        rejectedGuardrailCount: 0,
        streaming: true,
        error: null,
      },
    ]);

    const result = await streamCopilotResponse(
      {
        command,
        resumeData: data,
        designConfig,
        jobDescription: jobDescription || undefined,
        turnCount,
        history: buildHistory(),
      },
      {
        signal: controller.signal,
        onExplanationDelta: (acc) => {
          setEntries((prev) =>
            prev.map((e) => (e.id === entryId ? { ...e, explanation: acc } : e))
          );
        },
        onOperations: (ops, rejectedGuardrailCount) => {
          setEntries((prev) =>
            prev.map((e) =>
              e.id === entryId
                ? {
                    ...e,
                    rejectedGuardrailCount,
                    operations: ops.map((op, idx) => ({
                      id: `${entryId}-op-${idx}`,
                      operation: op,
                      status: "pending",
                    })),
                  }
                : e
            )
          );
        },
      }
    );

    setStreamingEntryId(null);
    setUsageRefreshKey((k) => k + 1);

    if (!result.ok) {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === entryId ? { ...e, streaming: false, error: result.error } : e
        )
      );
      return;
    }

    setEntries((prev) =>
      prev.map((e) =>
        e.id === entryId
          ? {
              ...e,
              streaming: false,
              explanation:
                result.explanation ||
                e.explanation ||
                (result.aborted ? "Stopped before completing." : ""),
              rejectedGuardrailCount: result.rejectedCount,
              operations:
                e.operations.length > 0
                  ? e.operations
                  : result.operations.map((op, idx) => ({
                      id: `${entryId}-op-${idx}`,
                      operation: op,
                      status: "pending",
                    })),
            }
          : e
      )
    );
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleResetChat = () => {
    abortRef.current?.abort();
    setStreamingEntryId(null);
    setEntries([]);
    setCommandInput("");
  };

  const handleAcceptSingle = (entryId: string, opItem: ProposalOperationItem) => {
    onApplyOperation(opItem.operation);
    setEntries((prev) =>
      prev.map((e) =>
        e.id === entryId
          ? {
              ...e,
              operations: e.operations.map((o) =>
                o.id === opItem.id ? { ...o, status: "accepted" } : o
              ),
            }
          : e
      )
    );
    toast.success("Applied Copilot edit", {
      description: "Press Ctrl+Z anytime to undo.",
    });
  };

  const handleRejectSingle = (entryId: string, opItemId: string) => {
    setEntries((prev) =>
      prev.map((e) =>
        e.id === entryId
          ? {
              ...e,
              operations: e.operations.map((o) =>
                o.id === opItemId ? { ...o, status: "rejected" } : o
              ),
            }
          : e
      )
    );
  };

  const handleAcceptAll = (entry: CopilotMessageEntry) => {
    const pendingOps = entry.operations.filter((o) => o.status === "pending");
    if (pendingOps.length === 0) return;

    onApplyAllOperations(pendingOps.map((o) => o.operation));
    setEntries((prev) =>
      prev.map((e) =>
        e.id === entry.id
          ? {
              ...e,
              operations: e.operations.map((o) =>
                o.status === "pending" ? { ...o, status: "accepted" } : o
              ),
            }
          : e
      )
    );
    toast.success(`Applied ${pendingOps.length} Copilot edits`, {
      description: "Press Ctrl+Z anytime to undo.",
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b border-hairline px-5 py-4 pr-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SheetTitle className="flex items-center gap-2 text-base">
              <Bot className="h-4 w-4 text-accent-ink" aria-hidden="true" />
              Resumix Copilot
            </SheetTitle>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[10px]">
                Turn {turnCount}/{MAX_COPILOT_TURNS}
              </Badge>
              {entries.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handleResetChat}
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  New chat
                </Button>
              )}
            </div>
          </div>
          <SheetDescription className="text-xs">
            Type natural commands to propose typed resume diffs. Review every
            edit before applying; job-description text can never trigger edits.
          </SheetDescription>
        </SheetHeader>

        <div className="border-b border-hairline bg-canvas px-4 py-2.5">
          <AiUsageMeter refreshKey={usageRefreshKey} />
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {entries.length === 0 ? (
            <div className="space-y-3 rounded-lg border border-dashed border-hairline bg-canvas p-4">
              <p className="text-xs font-semibold text-ink">
                Try a command to start
              </p>
              <p className="text-xs leading-relaxed text-ink-muted">
                Copilot streams an explanation and returns strictly validated
                diffs across text, section order, section visibility, and layout
                design.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {STARTER_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    disabled={mode !== "cloud"}
                    onClick={() => void handleRunCommand(cmd)}
                    className="cursor-pointer rounded-md border border-hairline bg-surface px-2.5 py-1.5 text-left text-[11px] font-medium text-ink transition-colors hover:border-accent-ink/40 hover:bg-accent-tint hover:text-accent-ink disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            entries.map((entry) => {
              const pendingOps = entry.operations.filter(
                (o) => o.status === "pending"
              );
              const isOutdated =
                pendingOps.length > 0 &&
                entry.fingerprint !== currentFingerprint;

              return (
                <div
                  key={entry.id}
                  className="space-y-2.5 rounded-lg border border-hairline bg-surface p-3.5 shadow-e0"
                >
                  {/* User Command */}
                  <div className="flex items-start justify-between gap-2 border-b border-hairline pb-2">
                    <p className="text-xs font-semibold text-ink">
                      &ldquo;{entry.command}&rdquo;
                    </p>
                    {isOutdated && (
                      <Badge
                        variant="warn"
                        className="shrink-0 text-[10px]"
                        title="Your resume changed after this proposal was created"
                      >
                        Outdated
                      </Badge>
                    )}
                  </div>

                  {/* Streamed Explanation */}
                  {entry.explanation ? (
                    <p className="text-xs leading-relaxed text-ink-muted">
                      {entry.explanation}
                    </p>
                  ) : entry.streaming ? (
                    <div className="flex items-center gap-2 text-xs text-ink-muted">
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin text-accent-ink"
                        aria-hidden="true"
                      />
                      Streaming explanation &amp; validating edits...
                    </div>
                  ) : null}

                  {/* Error Banner */}
                  {entry.error && (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger/25 bg-danger-tint px-2.5 py-2 text-xs text-danger"
                    >
                      <span>{entry.error}</span>
                      {!turnLimitReached && (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => void handleRunCommand(entry.command)}
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          Retry
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Outdated Warning Banner */}
                  {isOutdated && (
                    <div
                      role="status"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-warn/30 bg-warn-tint px-2.5 py-2 text-[11px] text-warn"
                    >
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        Resume changed since this proposal was generated.
                      </span>
                      {!turnLimitReached && (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => void handleRunCommand(entry.command)}
                        >
                          Re-run command
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Proposed Validated Edits */}
                  {entry.operations.length > 0 && (
                    <div className="space-y-2.5 pt-1">
                      {pendingOps.length >= 2 && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-ink-muted">
                            {pendingOps.length} proposed changes
                          </span>
                          <Button
                            type="button"
                            variant="accent"
                            size="xs"
                            disabled={isOutdated}
                            onClick={() => handleAcceptAll(entry)}
                          >
                            <CheckCheck
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            Accept all
                          </Button>
                        </div>
                      )}

                      {entry.operations.map((opItem) => {
                        const diff = describeCopilotOperation(
                          opItem.operation,
                          data,
                          designConfig,
                          accentColor
                        );

                        return (
                          <div
                            key={opItem.id}
                            className="space-y-2 rounded-md border border-hairline bg-canvas p-2.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="font-semibold text-ink">
                                {diff.title}
                              </span>
                              {opItem.status === "accepted" ? (
                                <Badge variant="pass" className="text-[10px]">
                                  Applied
                                </Badge>
                              ) : opItem.status === "rejected" ? (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px]"
                                >
                                  Rejected
                                </Badge>
                              ) : null}
                            </div>

                            <p className="text-[11px] text-ink-muted">
                              {opItem.operation.reason}
                            </p>

                            {diff.isTextDiff ? (
                              <WordDiffView
                                before={diff.before}
                                after={diff.after}
                              />
                            ) : (
                              <div className="space-y-1 rounded-sm border border-hairline bg-surface p-2 text-[11px]">
                                <p className="text-ink-muted line-through">
                                  {diff.before}
                                </p>
                                <p className="font-medium text-signal">
                                  {diff.after}
                                </p>
                              </div>
                            )}

                            {opItem.status === "pending" && (
                              <div className="flex items-center justify-end gap-1.5 pt-0.5">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  onClick={() =>
                                    handleRejectSingle(entry.id, opItem.id)
                                  }
                                >
                                  <X className="h-3 w-3" aria-hidden="true" />
                                  Reject
                                </Button>
                                <Button
                                  type="button"
                                  variant="accent"
                                  size="xs"
                                  disabled={isOutdated}
                                  onClick={() =>
                                    handleAcceptSingle(entry.id, opItem)
                                  }
                                >
                                  <Check
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  Accept
                                </Button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!entry.streaming &&
                    !entry.error &&
                    entry.operations.length === 0 && (
                      <p className="text-[11px] text-ink-muted">
                        No safe edit operations were proposed for that command.
                        {entry.rejectedGuardrailCount > 0
                          ? ` (${entry.rejectedGuardrailCount} invalid operation blocked by guardrails.)`
                          : ""}
                      </p>
                    )}
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Command Composer */}
        <div className="border-t border-hairline bg-surface p-4">
          {mode === "cloud" && <AiFeedback area="Copilot" />}
          {turnLimitReached ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-warn/30 bg-warn-tint px-3 py-2.5 text-xs text-warn">
              <span>
                Turn cap reached ({MAX_COPILOT_TURNS}/{MAX_COPILOT_TURNS}).
              </span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleResetChat}
              >
                Start new conversation
              </Button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (mode === "cloud") {
                  void handleRunCommand(commandInput);
                }
              }}
              className="space-y-2.5"
            >
              <Textarea
                label="Ask Resumix Copilot"
                data-native-undo="true"
                rows={2}
                value={commandInput}
                disabled={isStreaming}
                placeholder='e.g. "Shorten my summary" or "Move Skills above Education"'
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && mode === "cloud") {
                    e.preventDefault();
                    void handleRunCommand(commandInput);
                  }
                }}
                className="min-h-14 text-xs"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-ink-muted">
                  Enter to send · Ctrl+Z undoes applied edits
                </span>

                {mode === "cloud" ? (
                  isStreaming ? (
                    <Button
                      type="button"
                      variant="destructive"
                      size="xs"
                      onClick={handleStop}
                    >
                      <Square className="h-3 w-3" aria-hidden="true" />
                      Stop
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      variant="accent"
                      size="xs"
                      disabled={commandInput.trim().length < 2}
                    >
                      <Send className="h-3 w-3" aria-hidden="true" />
                      Propose edits
                    </Button>
                  )
                ) : (
                  <GuestActionGate>
                    <Button type="button" variant="accent" size="xs">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Sync for Copilot
                    </Button>
                  </GuestActionGate>
                )}
              </div>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

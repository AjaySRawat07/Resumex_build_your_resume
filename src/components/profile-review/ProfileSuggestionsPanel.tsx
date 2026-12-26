"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AiFeedback } from "@/components/shared/AiFeedback";
import { WordDiffView } from "@/components/shared/WordDiffView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { Textarea } from "@/components/ui/textarea";
import {
  computeSectionFingerprint,
  PLATFORM_LABELS,
  type ProfileEditSuggestion,
  type ProfileReviewDraft,
  type ProfileSectionKey,
} from "@/lib/profile-review";
import {
  previewSuggestionDelta,
  type ProfileScoreResult,
  type ScoreProfileOptions,
} from "@/lib/profile-score";

export interface AppliedEditRecord {
  suggestionId: string;
  section: ProfileSectionKey;
  previousValue: string;
  appliedValue: string;
}

interface ProfileSuggestionsPanelProps {
  draft: ProfileReviewDraft;
  score: ProfileScoreResult;
  scoreOptions: ScoreProfileOptions;
  suggestions: ProfileEditSuggestion[];
  appliedMap: Record<string, AppliedEditRecord>;
  skippedIds: Record<string, boolean>;
  selectedAiSections: ProfileSectionKey[];
  includeResumeEvidence: boolean;
  onToggleResumeEvidence: (include: boolean) => void;
  onToggleAiSection: (section: ProfileSectionKey) => void;
  aiLoading: boolean;
  aiError: string | null;
  aiNotice: string | null;
  onRequestAi: () => void;
  onApply: (suggestion: ProfileEditSuggestion, customAfter?: string) => void;
  onSkip: (suggestionId: string) => void;
  onUndo: (suggestionId: string) => void;
}

export function ProfileSuggestionsPanel({
  draft,
  score,
  scoreOptions,
  suggestions,
  appliedMap,
  skippedIds,
  selectedAiSections,
  includeResumeEvidence,
  onToggleResumeEvidence,
  onToggleAiSection,
  aiLoading,
  aiError,
  aiNotice,
  onRequestAi,
  onApply,
  onSkip,
  onUndo,
}: ProfileSuggestionsPanelProps) {
  const labels = PLATFORM_LABELS[draft.platform];
  const [openId, setOpenId] = useState<string | null>(suggestions[0]?.id ?? null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraftText, setEditDraftText] = useState("");
  const [showAiPanel, setShowAiPanel] = useState(false);

  const visibleSuggestions = suggestions.slice(0, 3);
  const effectiveOpenId =
    openId && visibleSuggestions.some((s) => s.id === openId)
      ? openId
      : visibleSuggestions[0]?.id ?? null;

  const appliedCount = visibleSuggestions.filter((s) =>
    Boolean(appliedMap[s.id])
  ).length;

  const allSectionOptions: Array<{ key: ProfileSectionKey; label: string }> = [
    { key: "headline", label: labels.headline },
    { key: "about", label: labels.about },
    { key: "skills", label: labels.skills },
    {
      key: "experience",
      label: draft.useProjects ? labels.projectsLabel : labels.experience,
    },
    ...(draft.platform === "naukri"
      ? [{ key: "preferences" as const, label: labels.roleFocusArea }]
      : []),
  ];
  const sectionOptions = allSectionOptions.filter(
    (opt) => draft.sectionStatus[opt.key] !== "skipped"
  );

  return (
    <Card className="p-5 sm:p-7" elevation="2">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <div className="min-w-0">
          <h2 className="text-[20px] font-bold tracking-tight text-ink">
            Suggested edits
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Review each change before applying. You stay in control of every word.
          </p>
        </div>
        <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ink-muted">
          {appliedCount} of {visibleSuggestions.length} applied
        </span>
      </div>

      {aiNotice && (
        <div className="mb-4">
          <Notice>{aiNotice}</Notice>
        </div>
      )}

      {aiError && (
        <div className="mb-4">
          <Notice error>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{aiError}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRequestAi}
                disabled={aiLoading}
              >
                Retry AI edits
              </Button>
            </div>
          </Notice>
        </div>
      )}

      {visibleSuggestions.length === 0 ? (
        <div className="rounded-xl border border-hairline bg-surface-subtle/50 p-5 text-sm leading-6 text-ink-muted">
          <p className="font-semibold text-ink">
            No immediate rule-based fixes needed for the sections supplied.
          </p>
          <p className="mt-1">
            You can still request optional AI wording edits below, or copy your
            updated sections directly from the editor.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-hairline border-y border-hairline">
          {visibleSuggestions.map((suggestion, index) => {
            const isOpen = effectiveOpenId === suggestion.id;
            const applied = appliedMap[suggestion.id];
            const isSkipped = Boolean(skippedIds[suggestion.id]);
            const currentFp = computeSectionFingerprint(
              draft,
              suggestion.section
            );
            const isStale = !applied && suggestion.fingerprint !== currentFp;
            const isEditing = editingId === suggestion.id;

            const deltaPreview =
              !applied && !isStale && suggestion.after !== suggestion.before
                ? previewSuggestionDelta(draft, score, suggestion, scoreOptions)
                : null;

            return (
              <section
                key={suggestion.id}
                aria-labelledby={`suggestion-heading-${suggestion.id}`}
                className="py-1"
              >
                <h3
                  id={`suggestion-heading-${suggestion.id}`}
                  className="text-base font-bold"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`suggestion-body-${suggestion.id}`}
                    onClick={() =>
                      setOpenId(isOpen ? null : suggestion.id)
                    }
                    className="flex min-h-12 w-full items-center gap-3 py-3 text-left transition-colors hover:text-accent-ink"
                  >
                    <span
                      className={
                        applied
                          ? "grid size-7 shrink-0 place-items-center rounded-lg bg-signal-tint text-xs font-bold text-signal"
                          : "grid size-7 shrink-0 place-items-center rounded-lg bg-accent-tint text-xs font-bold text-accent-ink"
                      }
                      aria-hidden="true"
                    >
                      {applied ? <Check size={15} /> : index + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-[15px] font-bold leading-snug wrap-anywhere text-ink">
                      {suggestion.title}
                    </span>
                    {applied && <Badge variant="secondary">Applied</Badge>}
                    {isSkipped && !applied && (
                      <Badge variant="outline">Skipped</Badge>
                    )}
                    {isStale && (
                      <Badge variant="outline">Outdated</Badge>
                    )}
                    <ChevronDown
                      size={18}
                      aria-hidden
                      className={`shrink-0 text-ink-muted transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </h3>

                {isOpen && (
                  <div
                    id={`suggestion-body-${suggestion.id}`}
                    className="space-y-3.5 pb-4 pl-0 sm:pl-10"
                  >
                    <p className="text-sm leading-6 text-ink-muted">
                      {suggestion.reason}
                    </p>

                    {isStale ? (
                      <div className="flex items-start gap-2 rounded-xl border border-warn/40 bg-warn-tint/50 p-3 text-xs leading-5 text-ink">
                        <AlertTriangle
                          size={16}
                          className="mt-0.5 shrink-0 text-warn"
                          aria-hidden
                        />
                        <span>
                          This section changed after the suggestion was created.
                          Request fresh suggestions or edit the section directly.
                        </span>
                      </div>
                    ) : applied ? (
                      <div className="space-y-3">
                        <div className="rounded-xl border border-hairline bg-surface-subtle/50 p-3 text-sm">
                          <p className="text-xs font-bold text-signal">
                            Applied to {suggestion.section}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap wrap-anywhere text-ink">
                            {applied.appliedValue}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => onUndo(suggestion.id)}
                        >
                          <RotateCcw size={16} /> Undo
                        </Button>
                      </div>
                    ) : (
                      <>
                        {suggestion.missingFactPrompt ? (
                          <div className="rounded-xl border border-hairline bg-surface-subtle/60 p-3.5 text-sm leading-6 text-ink">
                            <p className="text-xs font-bold text-accent-ink">
                              Fact needed (never invented)
                            </p>
                            <p className="mt-1">{suggestion.missingFactPrompt}</p>
                          </div>
                        ) : (
                          <div className="space-y-2.5 rounded-xl border border-hairline bg-surface-subtle/40 p-3.5">
                            <div>
                              <span className="block text-xs font-bold text-ink-muted">
                                Before
                              </span>
                              <p className="mt-0.5 whitespace-pre-wrap text-sm wrap-anywhere text-ink-muted">
                                {suggestion.before || "(Empty section)"}
                              </p>
                            </div>
                            <div className="border-t border-hairline pt-2.5">
                              <span className="block text-xs font-bold text-signal">
                                Suggested
                              </span>
                              <p className="mt-0.5 whitespace-pre-wrap text-sm font-semibold wrap-anywhere text-ink">
                                {suggestion.after}
                              </p>
                            </div>
                            {suggestion.before && (
                              <div className="border-t border-hairline pt-2.5">
                                <span className="mb-1.5 block text-xs font-bold text-ink-muted">
                                  Word comparison
                                </span>
                                <WordDiffView
                                  before={suggestion.before}
                                  after={suggestion.after}
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {suggestion.evidence && (
                          <details className="rounded-lg border border-hairline bg-surface-subtle/50 px-3 py-1.5 text-xs text-ink-muted">
                            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 font-bold text-accent-ink">
                              <span>View source</span>
                              {suggestion.resolvedSourceLabel && (
                                <span className="font-semibold text-ink-muted">
                                  {suggestion.resolvedSourceLabel}
                                </span>
                              )}
                            </summary>
                            <p className="pb-2 leading-5 text-ink">
                              “{suggestion.evidence}”
                            </p>
                          </details>
                        )}

                        {deltaPreview && (
                          <p className="text-xs font-bold text-signal">
                            {deltaPreview.areaDeltas.length > 0
                              ? deltaPreview.areaDeltas
                                  .map(
                                    (d) =>
                                      `${d.label} ${
                                        d.delta > 0 ? `+${d.delta}` : d.delta
                                      }`
                                  )
                                  .join(" · ")
                              : "Improves wording · Score unchanged"}
                          </p>
                        )}

                        {isEditing ? (
                          <div className="space-y-2.5">
                            <Textarea
                              label="Edit suggested text"
                              rows={3}
                              value={editDraftText}
                              onChange={(e) => setEditDraftText(e.target.value)}
                            />
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                onClick={() => {
                                  if (editDraftText.trim()) {
                                    onApply(suggestion, editDraftText.trim());
                                    setEditingId(null);
                                  }
                                }}
                                disabled={!editDraftText.trim()}
                              >
                                Apply edited change
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {!suggestion.missingFactPrompt && (
                              <Button
                                type="button"
                                onClick={() => onApply(suggestion)}
                              >
                                Apply change
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setEditingId(suggestion.id);
                                setEditDraftText(suggestion.after);
                              }}
                            >
                              <Pencil size={15} />{" "}
                              {suggestion.missingFactPrompt
                                ? "Add your result"
                                : "Edit"}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                onSkip(suggestion.id);
                                const next = visibleSuggestions.find(
                                  (s) =>
                                    s.id !== suggestion.id &&
                                    !appliedMap[s.id] &&
                                    !skippedIds[s.id]
                                );
                                setOpenId(next?.id ?? null);
                              }}
                            >
                              Skip
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Optional AI edit suggestions disclosure & privacy transparency */}
      <div className="mt-5 space-y-3 rounded-xl border border-hairline bg-surface-subtle/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-ink">
              Optional AI wording suggestions
            </h3>
            <p className="mt-0.5 text-xs leading-5 text-ink-muted">
              Rule-based scoring works without AI. Choose which sections to send
              for up to 3 grounded rewrite ideas.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowAiPanel((prev) => !prev)}
            aria-expanded={showAiPanel}
          >
            <Sparkles size={16} />{" "}
            {showAiPanel ? "Hide AI options" : "Suggest edits"}
          </Button>
        </div>

        {showAiPanel && (
          <div className="space-y-3 border-t border-hairline pt-3">
            <fieldset>
              <legend className="text-xs font-bold text-ink">
                Sections to include in this request
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {sectionOptions.map((opt) => {
                  const checked = selectedAiSections.includes(opt.key);
                  return (
                    <label
                      key={opt.key}
                      className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-hairline bg-surface px-3 text-xs font-bold text-ink"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleAiSection(opt.key)}
                        className="size-4 accent-accent-ink"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {draft.selectedResumeId && (
              <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-hairline bg-surface px-3 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={includeResumeEvidence}
                  onChange={(e) => onToggleResumeEvidence(e.target.checked)}
                  className="size-4 accent-accent-ink"
                />
                <span>
                  Share selected saved resume as supporting evidence
                </span>
              </label>
            )}

            <p className="flex items-start gap-2 text-xs leading-5 text-ink-muted">
              <ShieldCheck
                size={16}
                className="mt-0.5 shrink-0 text-accent-ink"
                aria-hidden
              />
              <span>
                Only your target role, selected sections, approved supporting
                excerpts
                {draft.selectedResumeId && includeResumeEvidence
                  ? ", selected saved resume"
                  : ""}
                {draft.jobDescription.trim()
                  ? `, and job description (${draft.jobDescription.trim().length.toLocaleString("en-US")} chars)`
                  : ""}{" "}
                are sent to Gemini (or OpenAI backup if configured). Profile
                links and screenshots are never sent here, and the AI never sets
                your score.
              </span>
            </p>

            <Button
              type="button"
              onClick={onRequestAi}
              loading={aiLoading}
              disabled={selectedAiSections.length === 0}
            >
              <Sparkles size={16} />
              {aiLoading ? "Drafting suggestions…" : "Get AI edit suggestions"}
            </Button>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
        <AiFeedback area={labels.feedbackArea} />
      </div>
    </Card>
  );
}

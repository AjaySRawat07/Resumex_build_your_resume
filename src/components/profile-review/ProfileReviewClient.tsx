"use client";

import "./profile-review.css";
import { useMemo, useRef, useState } from "react";
import { ClipboardPenLine, RotateCcw } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { AccountSettings } from "@/components/dashboard/AccountSettings";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { SegmentPicker } from "@/components/ui/segment-picker";
import { authenticatedFetch } from "@/lib/access";
import {
  computeDraftFingerprint,
  createEmptyDraft,
  createSampleDraft,
  PLATFORM_LABELS,
  validateProfileDraft,
  type ProfileEditSuggestion,
  type ProfilePlatform,
  type ProfileReviewAiResponse,
  type ProfileReviewDraft,
  type ProfileSectionKey,
  type SavedResumeSummary,
  type SectionStatus,
} from "@/lib/profile-review";
import {
  applySectionValue,
  buildRuleSuggestions,
  scoreProfile,
} from "@/lib/profile-score";
import { ProfileScoreCard } from "./ProfileScoreCard";
import { ProfileSectionEditor } from "./ProfileSectionEditor";
import {
  ProfileSuggestionsPanel,
  type AppliedEditRecord,
} from "./ProfileSuggestionsPanel";

const PLATFORM_OPTIONS = [
  { value: "linkedin" as const, label: "LinkedIn" },
  { value: "naukri" as const, label: "Naukri" },
];

interface PlatformState {
  draft: ProfileReviewDraft;
  originalDraft: ProfileReviewDraft;
  isSample: boolean;
  aiSuggestions: ProfileEditSuggestion[] | null;
  appliedMap: Record<string, AppliedEditRecord>;
  skippedIds: Record<string, boolean>;
  evidenceConfirmations: Record<string, boolean>;
  selectedAiSections: ProfileSectionKey[];
  fieldErrors: Partial<Record<string, string>>;
  aiError: string | null;
  aiNotice: string | null;
}

function createInitialPlatformState(platform: ProfilePlatform): PlatformState {
  const sample = createSampleDraft(platform);
  return {
    draft: sample,
    originalDraft: createSampleDraft(platform),
    isSample: true,
    aiSuggestions: null,
    appliedMap: {},
    skippedIds: {},
    evidenceConfirmations: {},
    selectedAiSections:
      platform === "linkedin"
        ? ["headline", "about", "experience"]
        : ["headline", "about", "skills"],
    fieldErrors: {},
    aiError: null,
    aiNotice: null,
  };
}

function getSectionRawText(
  draft: ProfileReviewDraft,
  section: ProfileSectionKey
): string {
  if (section === "preferences") {
    return [draft.desiredRole.trim(), draft.locationPreference.trim()]
      .filter(Boolean)
      .join(" | ");
  }
  return draft[section];
}

function smoothScrollTo(element: HTMLElement | null) {
  if (!element) return;
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({
    behavior: reduced ? "auto" : "smooth",
    block: "start",
  });
}

export function ProfileReviewClient({
  savedResumes,
}: {
  savedResumes: SavedResumeSummary[];
}) {
  const clerkMounted = useClerkMounted();
  const [platform, setPlatform] = useState<ProfilePlatform>("linkedin");
  const [stateByPlatform, setStateByPlatform] = useState<
    Record<ProfilePlatform, PlatformState>
  >(() => ({
    linkedin: createInitialPlatformState("linkedin"),
    naukri: createInitialPlatformState("naukri"),
  }));
  const [aiLoadingPlatform, setAiLoadingPlatform] =
    useState<ProfilePlatform | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const activeRequestToken = useRef(0);
  const reviewTopRef = useRef<HTMLDivElement>(null);

  const current = stateByPlatform[platform];
  const labels = PLATFORM_LABELS[platform];

  const selectedResume = useMemo(
    () =>
      savedResumes.find((r) => r.id === current.draft.selectedResumeId)
        ?.content ?? null,
    [savedResumes, current.draft.selectedResumeId]
  );

  const scoreOptions = useMemo(
    () => ({
      confirmedResume: selectedResume,
      evidenceConfirmations: current.evidenceConfirmations,
    }),
    [selectedResume, current.evidenceConfirmations]
  );

  const currentScore = useMemo(
    () => scoreProfile(current.draft, scoreOptions),
    [current.draft, scoreOptions]
  );

  const originalScore = useMemo(
    () =>
      scoreProfile(current.originalDraft, {
        confirmedResume: selectedResume,
      }),
    [current.originalDraft, selectedResume]
  );

  const ruleSuggestions = useMemo(
    () => buildRuleSuggestions(current.draft, currentScore, selectedResume),
    [current.draft, currentScore, selectedResume]
  );

  const displayedSuggestions = useMemo(() => {
    const base =
      current.aiSuggestions && current.aiSuggestions.length > 0
        ? current.aiSuggestions
        : ruleSuggestions;
    // Keep applied cards visible even if draft changed after applying
    const byId = new Map<string, ProfileEditSuggestion>();
    for (const s of base) byId.set(s.id, s);
    return [...byId.values()].slice(0, 3);
  }, [current.aiSuggestions, ruleSuggestions]);

  function updatePlatformState(
    targetPlatform: ProfilePlatform,
    updater: (prev: PlatformState) => PlatformState
  ) {
    setStateByPlatform((all) => ({
      ...all,
      [targetPlatform]: updater(all[targetPlatform]),
    }));
  }

  function handlePlatformSwitch(next: ProfilePlatform) {
    if (next === platform) return;
    setPlatform(next);
    setAnnouncement(`Switched to ${PLATFORM_LABELS[next].name} profile review.`);
  }

  function handleDraftChange(patch: Partial<ProfileReviewDraft>) {
    updatePlatformState(platform, (prev) => {
      const nextDraft: ProfileReviewDraft = { ...prev.draft, ...patch };
      const clearedErrors = { ...prev.fieldErrors };
      for (const key of Object.keys(patch)) {
        delete clearedErrors[key];
      }
      return {
        ...prev,
        draft: nextDraft,
        isSample: false,
        fieldErrors: clearedErrors,
      };
    });
  }

  function handleSectionStatus(
    section: ProfileSectionKey,
    status: SectionStatus
  ) {
    updatePlatformState(platform, (prev) => ({
      ...prev,
      draft: {
        ...prev.draft,
        sectionStatus: {
          ...prev.draft.sectionStatus,
          [section]: status,
        },
      },
      isSample: false,
      selectedAiSections:
        status === "skipped"
          ? prev.selectedAiSections.filter((s) => s !== section)
          : prev.selectedAiSections,
    }));
    setAnnouncement(
      `${section} marked as ${
        status === "skipped"
          ? "skipped for now"
          : status === "empty"
            ? "missing on your profile"
            : "included"
      }.`
    );
  }

  function handleEvidenceConfirm(checkId: string, confirmed: boolean) {
    updatePlatformState(platform, (prev) => ({
      ...prev,
      evidenceConfirmations: {
        ...prev.evidenceConfirmations,
        [checkId]: confirmed,
      },
    }));
    setAnnouncement(
      confirmed
        ? "Evidence confirmed and score recalculated."
        : "Evidence marked as needing clearer proof and score recalculated."
    );
  }

  function handleApplySuggestion(
    suggestion: ProfileEditSuggestion,
    customAfter?: string
  ) {
    const valueToApply = customAfter ?? suggestion.after;
    updatePlatformState(platform, (prev) => {
      const previousValue = getSectionRawText(prev.draft, suggestion.section);
      const nextDraft = applySectionValue(
        prev.draft,
        suggestion.section,
        valueToApply
      );
      return {
        ...prev,
        draft: nextDraft,
        // Preserve suggestion list so user can see Applied state and click Undo
        aiSuggestions:
          prev.aiSuggestions ??
          buildRuleSuggestions(
            prev.draft,
            scoreProfile(prev.draft, {
              confirmedResume: selectedResume,
              evidenceConfirmations: prev.evidenceConfirmations,
            }),
            selectedResume
          ),
        appliedMap: {
          ...prev.appliedMap,
          [suggestion.id]: {
            suggestionId: suggestion.id,
            section: suggestion.section,
            previousValue,
            appliedValue: valueToApply,
          },
        },
      };
    });
    setAnnouncement(
      `Applied "${suggestion.title}". Score recalculated.`
    );
  }

  function handleUndoSuggestion(suggestionId: string) {
    const applied = current.appliedMap[suggestionId];
    if (!applied) return;
    updatePlatformState(platform, (prev) => {
      const record = prev.appliedMap[suggestionId];
      if (!record) return prev;
      const nextApplied = { ...prev.appliedMap };
      delete nextApplied[suggestionId];
      return {
        ...prev,
        draft: applySectionValue(prev.draft, record.section, record.previousValue),
        appliedMap: nextApplied,
      };
    });
    setAnnouncement("Change undone and previous text restored.");
  }

  function handleSkipSuggestion(suggestionId: string) {
    updatePlatformState(platform, (prev) => ({
      ...prev,
      skippedIds: { ...prev.skippedIds, [suggestionId]: true },
    }));
    setAnnouncement("Suggestion skipped.");
  }

  function handleToggleAiSection(section: ProfileSectionKey) {
    updatePlatformState(platform, (prev) => {
      const exists = prev.selectedAiSections.includes(section);
      return {
        ...prev,
        selectedAiSections: exists
          ? prev.selectedAiSections.filter((s) => s !== section)
          : [...prev.selectedAiSections, section],
      };
    });
  }

  function handleReviewScore() {
    const validation = validateProfileDraft(current.draft);
    if (!validation.ok) {
      updatePlatformState(platform, (prev) => ({
        ...prev,
        fieldErrors: validation.fieldErrors,
      }));
      const firstMessage = Object.values(validation.fieldErrors)[0];
      setAnnouncement(firstMessage ?? "Check the highlighted fields.");
      return;
    }
    updatePlatformState(platform, (prev) => ({
      ...prev,
      draft: validation.data,
      originalDraft: prev.originalDraft.targetRole.trim()
        ? prev.originalDraft
        : validation.data,
      fieldErrors: {},
      aiError: null,
    }));
    const updatedScore = scoreProfile(validation.data, scoreOptions);
    setAnnouncement(
      updatedScore.totalScore !== null
        ? `Resumix profile score updated: ${updatedScore.totalScore} out of 100.`
        : "Partial profile review updated."
    );
    smoothScrollTo(reviewTopRef.current);
  }

  function handleStartFresh() {
    const empty = createEmptyDraft(platform);
    updatePlatformState(platform, () => ({
      draft: empty,
      originalDraft: createEmptyDraft(platform),
      isSample: false,
      aiSuggestions: null,
      appliedMap: {},
      skippedIds: {},
      evidenceConfirmations: {},
      selectedAiSections:
        platform === "linkedin"
          ? ["headline", "about", "experience"]
          : ["headline", "about", "skills"],
      fieldErrors: {},
      aiError: null,
      aiNotice: null,
    }));
    setAnnouncement(`Cleared ${labels.name} draft. Paste your profile sections below.`);
    const sectionsEl = document.getElementById("profile-sections");
    smoothScrollTo(sectionsEl);
  }

  function handleResetSample() {
    updatePlatformState(platform, () => createInitialPlatformState(platform));
    setAnnouncement(`Restored ${labels.name} sample profile.`);
  }

  async function handleRequestAi() {
    const validation = validateProfileDraft(current.draft);
    if (!validation.ok) {
      updatePlatformState(platform, (prev) => ({
        ...prev,
        fieldErrors: validation.fieldErrors,
        aiError:
          Object.values(validation.fieldErrors)[0] ??
          "Fix the highlighted profile fields before requesting AI edits.",
      }));
      return;
    }

    const reqPlatform = platform;
    const reqFingerprint = computeDraftFingerprint(validation.data);
    const token = ++activeRequestToken.current;

    setAiLoadingPlatform(reqPlatform);
    updatePlatformState(reqPlatform, (prev) => ({
      ...prev,
      fieldErrors: {},
      aiError: null,
      aiNotice: null,
    }));

    try {
      const response = await authenticatedFetch("/api/ai/profile-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draft: validation.data,
          selectedSections: current.selectedAiSections,
          draftFingerprint: reqFingerprint,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<
        ProfileReviewAiResponse & { error?: string; code?: string }
      >;

      // Ignore late responses if user switched platform, edited draft, or triggered a newer call
      if (token !== activeRequestToken.current) return;

      setStateByPlatform((all) => {
        const latest = all[reqPlatform];
        if (computeDraftFingerprint(latest.draft) !== reqFingerprint) {
          return all;
        }
        if (!response.ok) {
          return {
            ...all,
            [reqPlatform]: {
              ...latest,
              aiError:
                payload.error ??
                "AI suggestions are unavailable right now. Your rule-based score and tips remain available.",
            },
          };
        }

        const aiList = Array.isArray(payload.suggestions)
          ? payload.suggestions
          : [];
        const rejectedNote =
          typeof payload.rejectedCount === "number" && payload.rejectedCount > 0
            ? ` Filtered ${payload.rejectedCount} unsupported ${
                payload.rejectedCount === 1 ? "claim" : "claims"
              }.`
            : "";

        return {
          ...all,
          [reqPlatform]: {
            ...latest,
            aiSuggestions: aiList.length > 0 ? aiList : null,
            appliedMap: {},
            skippedIds: {},
            aiError: null,
            aiNotice:
              aiList.length > 0
                ? `Loaded ${aiList.length} grounded AI ${
                    aiList.length === 1 ? "suggestion" : "suggestions"
                  }.${rejectedNote}`
                : `No additional grounded AI edits were supported by your text.${rejectedNote} Rule-based tips remain below.`,
          },
        };
      });

      setAnnouncement(
        response.ok
          ? "Profile edit suggestions updated."
          : "AI suggestions could not load. Rule-based score and tips remain available."
      );
    } catch {
      if (token !== activeRequestToken.current) return;
      updatePlatformState(reqPlatform, (prev) => ({
        ...prev,
        aiError:
          "Connection interrupted while requesting AI suggestions. Your draft and rule-based score are kept.",
      }));
      setAnnouncement("Connection interrupted while requesting AI suggestions.");
    } finally {
      if (token === activeRequestToken.current) {
        setAiLoadingPlatform(null);
      }
    }
  }

  return (
    <div className="studio min-h-screen bg-canvas">
      <Navbar controls={clerkMounted && <AccountSettings />} />
      <main
        id="main-content"
        tabIndex={-1}
        className="profile-review-shell"
      >
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {announcement}
        </div>

        <div
          ref={reviewTopRef}
          className="profile-scroll-anchor mx-auto w-[92%] max-w-[1110px] space-y-6 sm:space-y-8"
        >
          {/* Page Header */}
          <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-[28px] font-bold tracking-tight text-ink sm:text-[36px]">
                Profile review
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-ink-muted wrap-anywhere sm:text-[15px]">
                Target role{" "}
                <strong className="font-bold text-ink">
                  {current.draft.targetRole.trim() || "Not set yet"}
                </strong>
                {current.isSample && (
                  <span className="ml-2 inline-flex rounded-full bg-accent-tint px-2.5 py-0.5 text-xs font-bold text-accent-ink">
                    Sample profile
                  </span>
                )}
              </p>
            </div>

            <div className="w-full shrink-0 sm:w-64">
              <SegmentPicker
                label="Choose profile platform"
                value={platform}
                options={PLATFORM_OPTIONS}
                onChange={handlePlatformSwitch}
              />
            </div>
          </header>

          {/* Primary Review Stage — Mobile stacks Score ABOVE Suggested Edits */}
          <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-7">
            <ProfileScoreCard
              score={currentScore}
              originalScore={originalScore}
              onEvidenceConfirm={handleEvidenceConfirm}
            />

            <ProfileSuggestionsPanel
              draft={current.draft}
              score={currentScore}
              scoreOptions={scoreOptions}
              suggestions={displayedSuggestions}
              appliedMap={current.appliedMap}
              skippedIds={current.skippedIds}
              selectedAiSections={current.selectedAiSections}
              onToggleAiSection={handleToggleAiSection}
              aiLoading={aiLoadingPlatform === platform}
              aiError={current.aiError}
              aiNotice={current.aiNotice}
              onRequestAi={handleRequestAi}
              onApply={handleApplySuggestion}
              onSkip={handleSkipSuggestion}
              onUndo={handleUndoSuggestion}
            />
          </div>

          {/* Paste / Edit / Copy Sections Stage */}
          <ProfileSectionEditor
            draft={current.draft}
            originalDraft={current.originalDraft}
            savedResumes={savedResumes}
            fieldErrors={current.fieldErrors}
            onChange={handleDraftChange}
            onSectionStatus={handleSectionStatus}
            onReviewScore={handleReviewScore}
            onAnnounce={setAnnouncement}
          />

          {/* Bottom Utility Bar matching Reference Snapshot */}
          <div className="flex flex-col items-start justify-between gap-3 border-t border-hairline pt-4 text-xs text-ink-muted sm:flex-row sm:items-center">
            <p>
              Draft stays in page memory · Nothing is saved to your resume or
              published externally.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleStartFresh}
              >
                <ClipboardPenLine size={15} /> Paste my profile
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetSample}
                className="text-accent-ink"
              >
                <RotateCcw size={15} /> Reset sample
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

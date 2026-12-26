"use client";

import "./profile-review.css";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  Camera,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { AccountSettings } from "@/components/dashboard/AccountSettings";
import { Navbar } from "@/components/layout/Navbar";
import { useClerkMounted } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SegmentPicker } from "@/components/ui/segment-picker";
import { Textarea } from "@/components/ui/textarea";
import { authenticatedFetch } from "@/lib/access";
import {
  evaluateJobCoverage,
  extractDeterministicJobRequirements,
  type ConfirmedJobRequirement,
  type JobRequirementPriority,
} from "@/lib/profile-job";
import {
  computeDraftFingerprint,
  createEmptyDraft,
  createSampleDraft,
  PLATFORM_LABELS,
  PROFILE_FIELD_LIMITS,
  validateProfileDraft,
  type ApprovedEvidenceItem,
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
import {
  buildDraftFromSnapshots,
  compareProfileHandles,
  validateProfileUrl,
  type ProfileExcerpt,
  type ProfileSourceStatus,
  type SectionProvenance,
  type SnapshotImageKind,
  type SnapshotUploadItem,
} from "@/lib/profile-source";
import { ProfileIntakeStep } from "./ProfileIntakeStep";
import { ProfileJobCoverageCard } from "./ProfileJobCoverageCard";
import { ProfileScoreCard } from "./ProfileScoreCard";
import { ProfileSectionEditor } from "./ProfileSectionEditor";
import { ProfileSnapshotStep } from "./ProfileSnapshotStep";
import {
  ProfileSuggestionsPanel,
  type AppliedEditRecord,
} from "./ProfileSuggestionsPanel";

const PLATFORM_OPTIONS = [
  { value: "linkedin" as const, label: "LinkedIn" },
  { value: "naukri" as const, label: "Naukri" },
];

type ReviewStep = "intake" | "snapshot" | "review";

function createEmptyProvenance(): Record<ProfileSectionKey, SectionProvenance> {
  const empty = (section: ProfileSectionKey): SectionProvenance => ({
    section,
    sourceIds: [],
    sourceLabels: [],
    originalExcerpts: [],
    hasConflict: false,
    hasUncertainQuality: false,
    confirmed: false,
    revision: 0,
  });
  return {
    headline: empty("headline"),
    about: empty("about"),
    skills: empty("skills"),
    experience: empty("experience"),
    preferences: empty("preferences"),
  };
}

interface PlatformState {
  step: ReviewStep;
  profileUrl: string;
  canonicalLink: string | null;
  enteredHandle: string | null;
  linkNote: string | null;
  urlError: string | null;
  roleError: string | null;
  sourceStatus: ProfileSourceStatus;
  handleConflictMessage: string | null;
  handleMatchMessage: string | null;
  snapshots: SnapshotUploadItem[];
  batchId: string;
  provenance: Record<ProfileSectionKey, SectionProvenance>;
  draft: ProfileReviewDraft;
  originalDraft: ProfileReviewDraft;
  isSample: boolean;
  jobRequirements: ConfirmedJobRequirement[];
  jobRequirementsConfirmed: boolean;
  jobRequirementsJdHash: string;
  jobFlaggedTooMany: boolean;
  jobError: string | null;
  aiSuggestions: ProfileEditSuggestion[] | null;
  appliedMap: Record<string, AppliedEditRecord>;
  skippedIds: Record<string, boolean>;
  evidenceConfirmations: Record<string, boolean>;
  selectedAiSections: ProfileSectionKey[];
  includeResumeEvidence: boolean;
  fieldErrors: Partial<Record<string, string>>;
  snapshotError: string | null;
  aiError: string | null;
  aiNotice: string | null;
}

function makeBatchId(platform: ProfilePlatform): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${platform}-${Date.now().toString(36)}-${rand}`;
}

function createInitialPlatformState(platform: ProfilePlatform): PlatformState {
  const empty = createEmptyDraft(platform);
  // Start with unseen sections marked skipped until confirmed or entered
  empty.sectionStatus = {
    headline: "skipped",
    about: "skipped",
    skills: "skipped",
    experience: "skipped",
    preferences: platform === "naukri" ? "skipped" : "supplied",
  };
  return {
    step: "intake",
    profileUrl: "",
    canonicalLink: null,
    enteredHandle: null,
    linkNote: null,
    urlError: null,
    roleError: null,
    sourceStatus: "unchecked",
    handleConflictMessage: null,
    handleMatchMessage: null,
    snapshots: [],
    batchId: makeBatchId(platform),
    provenance: createEmptyProvenance(),
    draft: empty,
    originalDraft: {
      ...empty,
      sectionStatus: { ...empty.sectionStatus },
    },
    isSample: false,
    jobRequirements: [],
    jobRequirementsConfirmed: false,
    jobRequirementsJdHash: "",
    jobFlaggedTooMany: false,
    jobError: null,
    aiSuggestions: null,
    appliedMap: {},
    skippedIds: {},
    evidenceConfirmations: {},
    selectedAiSections:
      platform === "linkedin"
        ? ["headline", "about", "experience"]
        : ["headline", "about", "skills"],
    includeResumeEvidence: true,
    fieldErrors: {},
    snapshotError: null,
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

function computeReviewRevision(state: PlatformState): string {
  const draftFp = computeDraftFingerprint(state.draft);
  const snapIds = state.snapshots.map((s) => `${s.id}:${s.status}`).join(",");
  const reqKey = state.jobRequirements
    .map((r) => `${r.id}:${r.priority}`)
    .join(",");
  return `${draftFp}|${state.canonicalLink ?? ""}|${snapIds}|${reqKey}|${state.selectedAiSections.join(",")}|${state.includeResumeEvidence}`;
}

function buildAllowedEvidenceForCoach(
  draft: ProfileReviewDraft
): ApprovedEvidenceItem[] {
  const labels = PLATFORM_LABELS[draft.platform];
  const rows: Array<{
    key: ProfileSectionKey;
    label: string;
    text: string;
  }> = [
    {
      key: "headline",
      label: labels.headline,
      text: draft.sectionStatus.headline === "supplied" ? draft.headline : "",
    },
    {
      key: "about",
      label: labels.about,
      text: draft.sectionStatus.about === "supplied" ? draft.about : "",
    },
    {
      key: "skills",
      label: labels.skills,
      text: draft.sectionStatus.skills === "supplied" ? draft.skills : "",
    },
    {
      key: "experience",
      label: draft.useProjects ? labels.projectsLabel : labels.experience,
      text:
        draft.sectionStatus.experience === "supplied" ? draft.experience : "",
    },
    ...(draft.platform === "naukri"
      ? [
          {
            key: "preferences" as const,
            label: labels.roleFocusArea,
            text:
              draft.sectionStatus.preferences === "supplied"
                ? [draft.desiredRole.trim(), draft.locationPreference.trim()]
                    .filter(Boolean)
                    .join(" | ")
                : "",
          },
        ]
      : []),
  ];

  return rows
    .filter((r) => r.text.trim().length > 0)
    .map((r) => ({
      sourceId: `profile:${r.key}`,
      sourceLabel: r.label,
      section: r.key,
      text: r.text.trim(),
    }));
}

function revokeSnapshotUrls(snapshots: readonly SnapshotUploadItem[]) {
  if (typeof URL === "undefined" || typeof URL.revokeObjectURL !== "function") {
    return;
  }
  for (const snap of snapshots) {
    if (snap.previewUrl) {
      URL.revokeObjectURL(snap.previewUrl);
    }
  }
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
  const [readingPlatform, setReadingPlatform] =
    useState<ProfilePlatform | null>(null);
  const [jobLoadingPlatform, setJobLoadingPlatform] =
    useState<ProfilePlatform | null>(null);
  const [aiLoadingPlatform, setAiLoadingPlatform] =
    useState<ProfilePlatform | null>(null);
  const [changeJobOpen, setChangeJobOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const activeCoachToken = useRef(0);
  const activeJobToken = useRef(0);
  const topAnchorRef = useRef<HTMLDivElement>(null);
  const latestStateRef = useRef(stateByPlatform);

  useEffect(() => {
    latestStateRef.current = stateByPlatform;
  }, [stateByPlatform]);

  // Revoke all in-memory screenshot object URLs on unmount
  useEffect(() => {
    return () => {
      revokeSnapshotUrls(latestStateRef.current.linkedin.snapshots);
      revokeSnapshotUrls(latestStateRef.current.naukri.snapshots);
    };
  }, []);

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

  const jobCoverage = useMemo(
    () =>
      evaluateJobCoverage({
        draft: current.draft,
        isProfilePartial: currentScore.isPartial,
        requirements: current.jobRequirements,
        requirementsListConfirmed: current.jobRequirementsConfirmed,
        confirmedResume: selectedResume,
      }),
    [
      current.draft,
      currentScore.isPartial,
      current.jobRequirements,
      current.jobRequirementsConfirmed,
      selectedResume,
    ]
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
    return base.slice(0, 3);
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
    setChangeJobOpen(false);
    setAnnouncement(
      `Switched to ${PLATFORM_LABELS[next].name} profile review.`
    );
  }

  // ---------- Step 1: Intake handlers (9A + 9B) ----------

  function handleProfileUrlChange(nextUrl: string) {
    updatePlatformState(platform, (prev) => {
      // Changing a link never carries an earlier account match or attaches earlier screenshots
      const changed = nextUrl.trim() !== prev.profileUrl.trim();
      if (changed && prev.snapshots.length > 0) {
        revokeSnapshotUrls(prev.snapshots);
      }
      return {
        ...prev,
        profileUrl: nextUrl,
        urlError: null,
        ...(changed
          ? {
              canonicalLink: null,
              enteredHandle: null,
              linkNote: null,
              sourceStatus: "unchecked",
              handleConflictMessage: null,
              handleMatchMessage: null,
              snapshots: [],
              batchId: makeBatchId(platform),
              provenance: createEmptyProvenance(),
            }
          : {}),
      };
    });
  }

  function validateTargetRoleForIntake(role: string): string | null {
    const clean = role.trim();
    if (clean.length < 2) {
      return "Enter a target role (at least 2 characters).";
    }
    if (clean.length > PROFILE_FIELD_LIMITS.targetRole) {
      return `Target role must be ${PROFILE_FIELD_LIMITS.targetRole} characters or fewer.`;
    }
    return null;
  }

  function seedLocalJobRequirementsIfNeeded(
    prev: PlatformState,
    jd: string
  ): Pick<
    PlatformState,
    "jobRequirements" | "jobRequirementsConfirmed" | "jobRequirementsJdHash"
  > {
    const clean = jd.trim();
    if (clean.length < 20) {
      return {
        jobRequirements: [],
        jobRequirementsConfirmed: false,
        jobRequirementsJdHash: "",
      };
    }
    if (prev.jobRequirementsJdHash === clean && prev.jobRequirements.length > 0) {
      return {
        jobRequirements: prev.jobRequirements,
        jobRequirementsConfirmed: prev.jobRequirementsConfirmed,
        jobRequirementsJdHash: prev.jobRequirementsJdHash,
      };
    }
    return {
      jobRequirements: extractDeterministicJobRequirements(clean),
      jobRequirementsConfirmed: false,
      jobRequirementsJdHash: clean,
    };
  }

  function handleCheckProfileLink() {
    const linkResult = validateProfileUrl(platform, current.profileUrl);
    const roleErr = validateTargetRoleForIntake(current.draft.targetRole);

    if (!linkResult.ok || roleErr) {
      updatePlatformState(platform, (prev) => ({
        ...prev,
        urlError: linkResult.ok ? null : linkResult.error,
        roleError: roleErr,
      }));
      setAnnouncement(
        (!linkResult.ok ? linkResult.error : roleErr) ?? "Check the highlighted fields."
      );
      return;
    }

    updatePlatformState(platform, (prev) => ({
      ...prev,
      step: "snapshot",
      canonicalLink: linkResult.canonicalUrl,
      enteredHandle: linkResult.handle,
      linkNote: linkResult.note,
      urlError: null,
      roleError: null,
      sourceStatus: "format_checked",
      handleConflictMessage: null,
      handleMatchMessage: null,
      ...seedLocalJobRequirementsIfNeeded(prev, prev.draft.jobDescription),
    }));
    setAnnouncement(
      "Link format checked locally. Add screenshots or fill in your sections to confirm."
    );
    smoothScrollTo(topAnchorRef.current);
  }

  function handleUseScreenshotsInstead() {
    const roleErr = validateTargetRoleForIntake(current.draft.targetRole);
    if (roleErr) {
      updatePlatformState(platform, (prev) => ({ ...prev, roleError: roleErr }));
      setAnnouncement(roleErr);
      return;
    }
    updatePlatformState(platform, (prev) => ({
      ...prev,
      step: "snapshot",
      urlError: null,
      roleError: null,
      sourceStatus: "unavailable",
      ...seedLocalJobRequirementsIfNeeded(prev, prev.draft.jobDescription),
    }));
    setAnnouncement("Upload screenshots or enter sections to continue.");
    smoothScrollTo(topAnchorRef.current);
  }

  function handleEnterManually() {
    const roleErr = validateTargetRoleForIntake(current.draft.targetRole);
    updatePlatformState(platform, (prev) => ({
      ...prev,
      step: "snapshot",
      urlError: null,
      roleError: roleErr ? null : null,
      sourceStatus: "unavailable",
      draft: {
        ...prev.draft,
        targetRole: prev.draft.targetRole.trim(),
        sectionStatus: {
          headline: "supplied",
          about: "supplied",
          skills: "supplied",
          experience: "supplied",
          preferences: "supplied",
        },
      },
      ...seedLocalJobRequirementsIfNeeded(prev, prev.draft.jobDescription),
    }));
    setAnnouncement("Manual entry ready. Paste your profile sections below.");
    smoothScrollTo(topAnchorRef.current);
  }

  function handleTrySample() {
    const sample = createSampleDraft(platform);
    const sampleOriginal = createSampleDraft(platform);
    updatePlatformState(platform, (prev) => {
      revokeSnapshotUrls(prev.snapshots);
      return {
        ...createInitialPlatformState(platform),
        step: "review",
        sourceStatus: "user_confirmed",
        draft: sample,
        originalDraft: sampleOriginal,
        isSample: true,
      };
    });
    setChangeJobOpen(false);
    setAnnouncement(`Loaded ${labels.name} sample profile review.`);
    smoothScrollTo(topAnchorRef.current);
  }

  // ---------- Step 2: Snapshot & Job Requirements handlers (9C + 9D) ----------

  function handleAddSnapshots(files: File[]) {
    updatePlatformState(platform, (prev) => {
      const nextItems: SnapshotUploadItem[] = files.map((file, idx) => ({
        id: `snap-${Date.now().toString(36)}-${prev.snapshots.length + idx + 1}`,
        label: `Screenshot ${prev.snapshots.length + idx + 1}`,
        previewUrl: URL.createObjectURL(file),
        file,
        status: "pending",
        excerpts: [],
      }));
      return {
        ...prev,
        snapshots: [...prev.snapshots, ...nextItems].slice(0, 5),
        snapshotError: null,
      };
    });
    setAnnouncement(
      `Added ${files.length} ${files.length === 1 ? "screenshot" : "screenshots"}.`
    );
  }

  function handleReplaceSnapshot(id: string, file: File) {
    updatePlatformState(platform, (prev) => {
      const nextSnapshots = prev.snapshots.map((snap) => {
        if (snap.id !== id) return snap;
        if (snap.previewUrl) URL.revokeObjectURL(snap.previewUrl);
        return {
          ...snap,
          file,
          previewUrl: URL.createObjectURL(file),
          status: "pending" as const,
          imageKind: undefined,
          visibleHandle: null,
          excerpts: [],
          error: undefined,
        };
      });
      return {
        ...prev,
        snapshots: nextSnapshots,
        snapshotError: null,
      };
    });
    setAnnouncement("Replaced screenshot. Click Read screenshots to transcribe it.");
  }

  function recomputeFromSnapshots(
    prev: PlatformState,
    snapshots: SnapshotUploadItem[]
  ): PlatformState {
    const merged = buildDraftFromSnapshots({
      platform: prev.draft.platform,
      targetRole: prev.draft.targetRole,
      jobDescription: prev.draft.jobDescription,
      selectedResumeId: prev.draft.selectedResumeId,
      snapshots,
      existingDraft: prev.draft,
    });

    let conflictMsg: string | null = null;
    let matchMsg: string | null = null;
    let nextStatus: ProfileSourceStatus = prev.sourceStatus;

    if (prev.enteredHandle && merged.visibleHandles.length > 0) {
      const comparisons = merged.visibleHandles.map((vh) => ({
        ...vh,
        outcome: compareProfileHandles(prev.enteredHandle, vh.handle),
      }));
      const mismatch = comparisons.find((c) => c.outcome === "mismatch");
      if (mismatch) {
        conflictMsg = `${mismatch.sourceLabel} shows handle "${mismatch.handle}", which does not match "${prev.enteredHandle}". Correct the link or remove that screenshot before continuing.`;
        nextStatus = "mismatch";
      } else if (comparisons.some((c) => c.outcome === "matches")) {
        matchMsg = `Screenshot link handle matches "${prev.enteredHandle}" (consistency check only — does not prove account ownership).`;
        nextStatus = "format_checked";
      }
    } else if (prev.sourceStatus === "mismatch") {
      nextStatus = prev.canonicalLink ? "format_checked" : "unavailable";
    }

    return {
      ...prev,
      snapshots,
      draft: merged.draft,
      provenance: merged.provenance,
      sourceStatus: nextStatus,
      handleConflictMessage: conflictMsg,
      handleMatchMessage: matchMsg,
    };
  }

  function handleRemoveSnapshot(id: string) {
    updatePlatformState(platform, (prev) => {
      const target = prev.snapshots.find((s) => s.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      const remaining = prev.snapshots.filter((s) => s.id !== id);
      return recomputeFromSnapshots(prev, remaining);
    });
    setAnnouncement("Removed screenshot.");
  }

  async function handleReadSnapshots() {
    const reqPlatform = platform;
    const snapState = stateByPlatform[reqPlatform];
    const toRead = snapState.snapshots.filter(
      (s) => s.status === "pending" || s.status === "error"
    );
    if (toRead.length === 0) return;

    setReadingPlatform(reqPlatform);
    updatePlatformState(reqPlatform, (prev) => ({
      ...prev,
      snapshotError: null,
    }));

    let workingSnapshots = [...snapState.snapshots];

    for (const item of toRead) {
      workingSnapshots = workingSnapshots.map((s) =>
        s.id === item.id ? { ...s, status: "reading", error: undefined } : s
      );
      updatePlatformState(reqPlatform, (prev) => ({
        ...prev,
        snapshots: workingSnapshots,
      }));

      try {
        const body = new FormData();
        body.set("image", item.file, `${item.id}.jpg`);
        body.set("platform", reqPlatform);
        body.set("sourceId", item.id);
        body.set("sourceLabel", item.label);
        body.set("batchId", snapState.batchId);

        const res = await authenticatedFetch("/api/ai/profile-snapshot", {
          method: "POST",
          body,
        });
        const data = (await res.json().catch(() => ({}))) as {
          imageKind?: SnapshotImageKind;
          visibleHandle?: string | null;
          excerpts?: ProfileExcerpt[];
          error?: string;
        };

        if (!res.ok) {
          workingSnapshots = workingSnapshots.map((s) =>
            s.id === item.id
              ? {
                  ...s,
                  status: "error",
                  error:
                    data.error ??
                    "Could not read this screenshot. Replace it or type the section manually.",
                }
              : s
          );
        } else {
          workingSnapshots = workingSnapshots.map((s) =>
            s.id === item.id
              ? {
                  ...s,
                  status: "done",
                  imageKind: data.imageKind ?? "unreadable",
                  visibleHandle: data.visibleHandle ?? null,
                  excerpts: Array.isArray(data.excerpts) ? data.excerpts : [],
                  error: undefined,
                }
              : s
          );
        }
      } catch {
        workingSnapshots = workingSnapshots.map((s) =>
          s.id === item.id
            ? {
                ...s,
                status: "error",
                error: "Connection interrupted. Replace or retry this screenshot.",
              }
            : s
        );
      }

      updatePlatformState(reqPlatform, (prev) =>
        recomputeFromSnapshots(prev, workingSnapshots)
      );
    }

    setReadingPlatform(null);
    setAnnouncement(
      "Finished reading screenshots. Review and confirm each section below."
    );
  }

  async function handleExtractJobRequirements(overrideRole?: string, overrideJd?: string) {
    const reqPlatform = platform;
    const role = (overrideRole ?? current.draft.targetRole).trim();
    const jd = (overrideJd ?? current.draft.jobDescription).trim();
    if (role.length < 2 || jd.length < 20) return;

    const token = ++activeJobToken.current;
    setJobLoadingPlatform(reqPlatform);
    updatePlatformState(reqPlatform, (prev) => ({ ...prev, jobError: null }));

    try {
      const res = await authenticatedFetch("/api/ai/profile-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: role, jobDescription: jd }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        requirements?: ConfirmedJobRequirement[];
        fallbackRequirements?: ConfirmedJobRequirement[];
        flaggedTooMany?: boolean;
        error?: string;
      };
      if (token !== activeJobToken.current) return;

      updatePlatformState(reqPlatform, (prev) => {
        if (prev.draft.jobDescription.trim() !== jd) return prev;
        if (!res.ok) {
          const fallback =
            data.fallbackRequirements ?? extractDeterministicJobRequirements(jd);
          return {
            ...prev,
            jobRequirements: fallback,
            jobRequirementsConfirmed: false,
            jobRequirementsJdHash: jd,
            jobError:
              data.error ??
              "Could not reach AI for job requirements. Review the locally extracted list instead.",
          };
        }
        return {
          ...prev,
          jobRequirements: Array.isArray(data.requirements)
            ? data.requirements
            : [],
          jobRequirementsConfirmed: false,
          jobRequirementsJdHash: jd,
          jobFlaggedTooMany: Boolean(data.flaggedTooMany),
          jobError: null,
        };
      });
      setAnnouncement("Job requirements extracted. Confirm or adjust them before reviewing.");
    } catch {
      if (token !== activeJobToken.current) return;
      updatePlatformState(reqPlatform, (prev) => ({
        ...prev,
        jobRequirements: extractDeterministicJobRequirements(jd),
        jobRequirementsConfirmed: false,
        jobRequirementsJdHash: jd,
        jobError:
          "Connection interrupted while extracting job criteria. Using local extraction.",
      }));
    } finally {
      if (token === activeJobToken.current) {
        setJobLoadingPlatform(null);
      }
    }
  }

  function handleConfirmAndReview() {
    if (current.sourceStatus === "mismatch" || current.handleConflictMessage) {
      setAnnouncement(
        "Resolve the conflicting screenshot handle before continuing."
      );
      return;
    }

    const validation = validateProfileDraft(current.draft);
    if (!validation.ok) {
      updatePlatformState(platform, (prev) => ({
        ...prev,
        fieldErrors: validation.fieldErrors,
      }));
      setAnnouncement(
        Object.values(validation.fieldErrors)[0] ??
          "Check the highlighted profile fields."
      );
      return;
    }

    updatePlatformState(platform, (prev) => ({
      ...prev,
      step: "review",
      sourceStatus:
        prev.sourceStatus === "account_matched"
          ? "account_matched"
          : "user_confirmed",
      draft: validation.data,
      originalDraft: {
        ...validation.data,
        sectionStatus: { ...validation.data.sectionStatus },
      },
      isSample: false,
      fieldErrors: {},
      aiSuggestions: null,
      appliedMap: {},
      skippedIds: {},
      aiError: null,
      aiNotice: null,
    }));
    setChangeJobOpen(false);
    const updatedScore = scoreProfile(validation.data, scoreOptions);
    setAnnouncement(
      updatedScore.totalScore !== null
        ? `Ready to review. Resumix profile score: ${updatedScore.totalScore} out of 100.`
        : "Partial profile review ready."
    );
    smoothScrollTo(topAnchorRef.current);
  }

  // ---------- Step 3: Review, Apply, Undo, Change Target Job, Coach (9E) ----------

  function handleDraftChange(patch: Partial<ProfileReviewDraft>) {
    updatePlatformState(platform, (prev) => {
      const nextDraft: ProfileReviewDraft = { ...prev.draft, ...patch };
      const clearedErrors = { ...prev.fieldErrors };
      for (const key of Object.keys(patch)) {
        delete clearedErrors[key];
      }
      const roleError =
        Object.hasOwn(patch, "targetRole") ? null : prev.roleError;
      return {
        ...prev,
        draft: nextDraft,
        roleError,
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
            ? "empty on your profile"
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
    setAnnouncement(`Applied "${suggestion.title}". Score recalculated.`);
  }

  function handleUndoSuggestion(suggestionId: string) {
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

  function handleApplyNewTargetJob() {
    const roleErr = validateTargetRoleForIntake(current.draft.targetRole);
    if (roleErr) {
      updatePlatformState(platform, (prev) => ({ ...prev, roleError: roleErr }));
      return;
    }
    // Re-evaluate BOTH original & edited drafts against the same new target; discard old advice
    updatePlatformState(platform, (prev) => ({
      ...prev,
      roleError: null,
      originalDraft: {
        ...prev.originalDraft,
        targetRole: prev.draft.targetRole.trim(),
        jobDescription: prev.draft.jobDescription.trim(),
      },
      draft: {
        ...prev.draft,
        targetRole: prev.draft.targetRole.trim(),
        jobDescription: prev.draft.jobDescription.trim(),
      },
      aiSuggestions: null,
      appliedMap: {},
      skippedIds: {},
      aiError: null,
      aiNotice: "Target job updated. Old advice was discarded while keeping your edited draft.",
      ...seedLocalJobRequirementsIfNeeded(prev, prev.draft.jobDescription),
    }));
    setChangeJobOpen(false);
    setAnnouncement("Target job updated and scores recalculated.");
  }

  function handleResetToIntake() {
    updatePlatformState(platform, (prev) => {
      revokeSnapshotUrls(prev.snapshots);
      return createInitialPlatformState(platform);
    });
    setChangeJobOpen(false);
    setAnnouncement(`Started a fresh ${labels.name} review.`);
    smoothScrollTo(topAnchorRef.current);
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
    const reqRevision = computeReviewRevision(current);
    const reqFingerprint = computeDraftFingerprint(validation.data);
    const token = ++activeCoachToken.current;
    const approvedEvidence = buildAllowedEvidenceForCoach(validation.data);
    const failedChecks = currentScore.checks
      .filter((c) => !c.passed)
      .map((c) => c.label);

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
          approvedEvidence,
          includeResumeEvidence: current.includeResumeEvidence,
          confirmedRequirements: current.jobRequirementsConfirmed
            ? current.jobRequirements.map((r) => ({
                label: r.label,
                priority: r.priority,
                quote: r.quote,
                alternatives: r.alternatives,
              }))
            : undefined,
          failedChecks,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<
        ProfileReviewAiResponse & { error?: string; code?: string }
      >;

      // Ignore late responses if user switched platform, changed job/draft, or sent another request
      if (token !== activeCoachToken.current) return;

      setStateByPlatform((all) => {
        const latest = all[reqPlatform];
        if (computeReviewRevision(latest) !== reqRevision) {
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
      if (token !== activeCoachToken.current) return;
      updatePlatformState(reqPlatform, (prev) => ({
        ...prev,
        aiError:
          "Connection interrupted while requesting AI suggestions. Your draft and rule-based score are kept.",
      }));
      setAnnouncement("Connection interrupted while requesting AI suggestions.");
    } finally {
      if (token === activeCoachToken.current) {
        setAiLoadingPlatform(null);
      }
    }
  }

  return (
    <div className="studio min-h-screen bg-canvas">
      <Navbar controls={clerkMounted && <AccountSettings />} />
      <main id="main-content" tabIndex={-1} className="profile-review-shell">
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {announcement}
        </div>

        <div
          ref={topAnchorRef}
          className="profile-scroll-anchor mx-auto w-[92%] max-w-[1110px] space-y-6 sm:space-y-8"
        >
          {/* Page Header */}
          <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-[28px] font-bold tracking-tight text-ink sm:text-[36px]">
                {current.step === "review" && current.draft.targetRole.trim()
                  ? `Review for ${current.draft.targetRole.trim()}`
                  : "Profile review"}
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-ink-muted wrap-anywhere sm:text-[15px]">
                {current.step === "intake" ? (
                  "See how your profile fits the job you want."
                ) : (
                  <>
                    Target role{" "}
                    <strong className="font-bold text-ink">
                      {current.draft.targetRole.trim() || "Not set yet"}
                    </strong>
                    {current.isSample && (
                      <span className="ml-2 inline-flex rounded-full bg-accent-tint px-2.5 py-0.5 text-xs font-bold text-accent-ink">
                        Sample profile
                      </span>
                    )}
                  </>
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

          {/* STEP 1 · Link-first intake */}
          {current.step === "intake" && (
            <ProfileIntakeStep
              platform={platform}
              profileUrl={current.profileUrl}
              targetRole={current.draft.targetRole}
              jobDescription={current.draft.jobDescription}
              selectedResumeId={current.draft.selectedResumeId}
              savedResumes={savedResumes}
              urlError={current.urlError}
              roleError={current.roleError}
              onProfileUrlChange={handleProfileUrlChange}
              onTargetRoleChange={(value) => handleDraftChange({ targetRole: value })}
              onJobDescriptionChange={(value) =>
                handleDraftChange({ jobDescription: value })
              }
              onSelectResume={(id) => handleDraftChange({ selectedResumeId: id })}
              onCheckLink={handleCheckProfileLink}
              onUseScreenshots={handleUseScreenshotsInstead}
              onEnterManually={handleEnterManually}
              onTrySample={handleTrySample}
            />
          )}

          {/* STEP 2 · Check source, read screenshots & confirm sections */}
          {current.step === "snapshot" && (
            <ProfileSnapshotStep
              draft={current.draft}
              canonicalLink={current.canonicalLink}
              linkNote={current.linkNote}
              sourceStatus={current.sourceStatus}
              handleConflictMessage={current.handleConflictMessage}
              handleMatchMessage={current.handleMatchMessage}
              snapshots={current.snapshots}
              provenance={current.provenance}
              fieldErrors={current.fieldErrors}
              readingSnapshots={readingPlatform === platform}
              snapshotError={current.snapshotError}
              jobRequirements={current.jobRequirements}
              jobRequirementsConfirmed={current.jobRequirementsConfirmed}
              jobLoading={jobLoadingPlatform === platform}
              jobError={current.jobError}
              jobFlaggedTooMany={current.jobFlaggedTooMany}
              onAddSnapshots={handleAddSnapshots}
              onReplaceSnapshot={handleReplaceSnapshot}
              onRemoveSnapshot={handleRemoveSnapshot}
              onReadSnapshots={handleReadSnapshots}
              onDraftChange={handleDraftChange}
              onSectionStatus={handleSectionStatus}
              onExtractJobRequirements={() => void handleExtractJobRequirements()}
              onUpdateJobRequirement={(id, patch) =>
                updatePlatformState(platform, (prev) => ({
                  ...prev,
                  jobRequirements: prev.jobRequirements.map((r) =>
                    r.id === id ? { ...r, ...patch } : r
                  ),
                }))
              }
              onRemoveJobRequirement={(id) =>
                updatePlatformState(platform, (prev) => ({
                  ...prev,
                  jobRequirements: prev.jobRequirements.filter((r) => r.id !== id),
                }))
              }
              onAddJobRequirement={(label, priority: JobRequirementPriority) =>
                updatePlatformState(platform, (prev) => ({
                  ...prev,
                  jobRequirements: [
                    ...prev.jobRequirements,
                    {
                      id: `manual-${Date.now().toString(36)}`,
                      label,
                      priority,
                      quote: label,
                      alternatives: [label],
                      confirmed: true,
                    },
                  ].slice(0, 12),
                }))
              }
              onConfirmJobRequirements={(confirmed) =>
                updatePlatformState(platform, (prev) => ({
                  ...prev,
                  jobRequirementsConfirmed: confirmed,
                }))
              }
              onBackToIntake={() =>
                updatePlatformState(platform, (prev) => ({
                  ...prev,
                  step: "intake",
                }))
              }
              onConfirmAndReview={handleConfirmAndReview}
            />
          )}

          {/* STEP 3 · Review rating, job coverage, and approved edits */}
          {current.step === "review" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-expanded={changeJobOpen}
                    onClick={() => setChangeJobOpen((prev) => !prev)}
                  >
                    <BriefcaseBusiness size={15} /> Change target job
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      updatePlatformState(platform, (prev) => ({
                        ...prev,
                        step: "snapshot",
                      }))
                    }
                  >
                    <Camera size={15} /> Update snapshot
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    smoothScrollTo(document.getElementById("profile-sections"))
                  }
                  className="text-accent-ink"
                >
                  Edit &amp; copy sections
                  <ChevronDown size={16} aria-hidden />
                </Button>
              </div>

              {changeJobOpen && (
                <Card className="p-5 sm:p-6" elevation="1">
                  <h2 className="text-base font-bold text-ink">
                    Change target job
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-ink-muted">
                    Reuses your confirmed profile content and keeps approved edits
                    as your active draft. Previous job advice will be discarded.
                  </p>
                  <div className="mt-4 grid gap-4">
                    <Input
                      label="New target role"
                      required
                      maxLength={PROFILE_FIELD_LIMITS.targetRole}
                      value={current.draft.targetRole}
                      error={current.roleError ?? undefined}
                      onChange={(e) =>
                        handleDraftChange({ targetRole: e.target.value })
                      }
                    />
                    <Textarea
                      label="New job description (optional)"
                      rows={3}
                      showCount
                      maxCount={PROFILE_FIELD_LIMITS.jobDescription}
                      maxLength={PROFILE_FIELD_LIMITS.jobDescription}
                      value={current.draft.jobDescription}
                      className="h-28"
                      onChange={(e) =>
                        handleDraftChange({ jobDescription: e.target.value })
                      }
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" onClick={handleApplyNewTargetJob}>
                        Re-evaluate for this job
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setChangeJobOpen(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </Card>
              )}

              {/* Primary Review Grid — Mobile stacks Score ABOVE Suggested Edits */}
              <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-7">
                <div className="space-y-6">
                  <ProfileScoreCard
                    score={currentScore}
                    originalScore={originalScore}
                    onEvidenceConfirm={handleEvidenceConfirm}
                  />
                  <ProfileJobCoverageCard coverage={jobCoverage} />
                </div>

                <ProfileSuggestionsPanel
                  draft={current.draft}
                  score={currentScore}
                  scoreOptions={scoreOptions}
                  suggestions={displayedSuggestions}
                  appliedMap={current.appliedMap}
                  skippedIds={current.skippedIds}
                  selectedAiSections={current.selectedAiSections}
                  includeResumeEvidence={current.includeResumeEvidence}
                  onToggleResumeEvidence={(include) =>
                    updatePlatformState(platform, (prev) => ({
                      ...prev,
                      includeResumeEvidence: include,
                    }))
                  }
                  onToggleAiSection={(section) =>
                    updatePlatformState(platform, (prev) => {
                      const exists = prev.selectedAiSections.includes(section);
                      return {
                        ...prev,
                        selectedAiSections: exists
                          ? prev.selectedAiSections.filter((s) => s !== section)
                          : [...prev.selectedAiSections, section],
                      };
                    })
                  }
                  aiLoading={aiLoadingPlatform === platform}
                  aiError={current.aiError}
                  aiNotice={current.aiNotice}
                  onRequestAi={handleRequestAi}
                  onApply={handleApplySuggestion}
                  onSkip={handleSkipSuggestion}
                  onUndo={handleUndoSuggestion}
                />
              </div>

              {/* Manual edit & Copy section workspace */}
              <ProfileSectionEditor
                draft={current.draft}
                originalDraft={current.originalDraft}
                savedResumes={savedResumes}
                fieldErrors={current.fieldErrors}
                onChange={handleDraftChange}
                onSectionStatus={handleSectionStatus}
                onReviewScore={() => {
                  const res = validateProfileDraft(current.draft);
                  if (!res.ok) {
                    updatePlatformState(platform, (prev) => ({
                      ...prev,
                      fieldErrors: res.fieldErrors,
                    }));
                    setAnnouncement(
                      Object.values(res.fieldErrors)[0] ??
                        "Check the highlighted fields."
                    );
                    return;
                  }
                  updatePlatformState(platform, (prev) => ({
                    ...prev,
                    draft: res.data,
                    fieldErrors: {},
                  }));
                  smoothScrollTo(topAnchorRef.current);
                }}
                onAnnounce={setAnnouncement}
              />
            </>
          )}

          {/* Bottom Utility Strip */}
          <div className="flex flex-col items-start justify-between gap-3 border-t border-hairline pt-4 text-xs text-ink-muted sm:flex-row sm:items-center">
            <p>
              Drafts and screenshots stay in page memory · Nothing is saved to
              your resume or published externally.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {current.step !== "intake" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetToIntake}
                  className="text-accent-ink"
                >
                  <RotateCcw size={15} /> Start over
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

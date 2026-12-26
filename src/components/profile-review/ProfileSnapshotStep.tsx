"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ImagePlus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  ZoomIn,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Textarea } from "@/components/ui/textarea";
import type {
  ConfirmedJobRequirement,
  JobRequirementPriority,
} from "@/lib/profile-job";
import {
  PLATFORM_LABELS,
  PROFILE_FIELD_LIMITS,
  type ProfileReviewDraft,
  type ProfileSectionKey,
  type SectionStatus,
} from "@/lib/profile-review";
import {
  getSourceStatusCopy,
  type ProfileSourceStatus,
  type SectionProvenance,
  type SnapshotUploadItem,
} from "@/lib/profile-source";

const MAX_SNAPSHOTS = 5;
const ACCEPTED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

/**
 * Re-encodes selected screenshots through an offscreen canvas to strip EXIF/metadata
 * and keep images cleanly under the 3 MB server limit before uploading.
 */
async function prepareCleanScreenshot(file: File): Promise<File> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file;
  }
  try {
    const bitmapUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode failed"));
        el.src = bitmapUrl;
      });
      const maxEdge = 2000;
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height, 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, w, h);
      const outType =
        file.type === "image/png" && w * h <= 2_400_000
          ? "image/png"
          : "image/jpeg";
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outType, 0.88)
      );
      if (!blob) return file;
      const ext = outType === "image/png" ? "png" : "jpg";
      return new File([blob], `snapshot.${ext}`, { type: outType });
    } finally {
      URL.revokeObjectURL(bitmapUrl);
    }
  } catch {
    return file;
  }
}

interface ProfileSnapshotStepProps {
  draft: ProfileReviewDraft;
  canonicalLink: string | null;
  linkNote: string | null;
  sourceStatus: ProfileSourceStatus;
  handleConflictMessage: string | null;
  handleMatchMessage: string | null;
  snapshots: SnapshotUploadItem[];
  provenance: Record<ProfileSectionKey, SectionProvenance>;
  fieldErrors: Partial<Record<string, string>>;
  readingSnapshots: boolean;
  snapshotError: string | null;
  jobRequirements: ConfirmedJobRequirement[];
  jobRequirementsConfirmed: boolean;
  jobLoading: boolean;
  jobError: string | null;
  jobFlaggedTooMany: boolean;
  onAddSnapshots: (files: File[]) => void;
  onReplaceSnapshot: (id: string, file: File) => void;
  onRemoveSnapshot: (id: string) => void;
  onReadSnapshots: () => void;
  onDraftChange: (patch: Partial<ProfileReviewDraft>) => void;
  onSectionStatus: (section: ProfileSectionKey, status: SectionStatus) => void;
  onExtractJobRequirements: () => void;
  onUpdateJobRequirement: (
    id: string,
    patch: Partial<ConfirmedJobRequirement>
  ) => void;
  onRemoveJobRequirement: (id: string) => void;
  onAddJobRequirement: (label: string, priority: JobRequirementPriority) => void;
  onConfirmJobRequirements: (confirmed: boolean) => void;
  onBackToIntake: () => void;
  onConfirmAndReview: () => void;
}

export function ProfileSnapshotStep({
  draft,
  canonicalLink,
  linkNote,
  sourceStatus,
  handleConflictMessage,
  handleMatchMessage,
  snapshots,
  provenance,
  fieldErrors,
  readingSnapshots,
  snapshotError,
  jobRequirements,
  jobRequirementsConfirmed,
  jobLoading,
  jobError,
  jobFlaggedTooMany,
  onAddSnapshots,
  onReplaceSnapshot,
  onRemoveSnapshot,
  onReadSnapshots,
  onDraftChange,
  onSectionStatus,
  onExtractJobRequirements,
  onUpdateJobRequirement,
  onRemoveJobRequirement,
  onAddJobRequirement,
  onConfirmJobRequirements,
  onBackToIntake,
  onConfirmAndReview,
}: ProfileSnapshotStepProps) {
  const labels = PLATFORM_LABELS[draft.platform];
  const statusCopy = getSourceStatusCopy(sourceStatus);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetIdRef = useRef<string | null>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadHintError, setUploadHintError] = useState<string | null>(null);
  const [zoomedSnap, setZoomedSnap] = useState<SnapshotUploadItem | null>(null);
  const [newCriterionLabel, setNewCriterionLabel] = useState("");
  const [newCriterionPriority, setNewCriterionPriority] =
    useState<JobRequirementPriority>("required");

  const sectionRows: Array<{
    key: ProfileSectionKey;
    label: string;
    hasValue: boolean;
  }> = [
    { key: "headline", label: labels.headline, hasValue: Boolean(draft.headline.trim()) },
    { key: "about", label: labels.about, hasValue: Boolean(draft.about.trim()) },
    { key: "skills", label: labels.skills, hasValue: Boolean(draft.skills.trim()) },
    {
      key: "experience",
      label: draft.useProjects ? labels.projectsLabel : labels.experience,
      hasValue: Boolean(draft.experience.trim()),
    },
    ...(draft.platform === "naukri"
      ? [
          {
            key: "preferences" as const,
            label: labels.roleFocusArea,
            hasValue: Boolean(
              draft.desiredRole.trim() || draft.locationPreference.trim()
            ),
          },
        ]
      : []),
  ];

  // Open only the first section needing attention by default
  const firstIssueKey =
    sectionRows.find((r) => {
      const prov = provenance[r.key];
      const st = draft.sectionStatus[r.key];
      return (
        Boolean(fieldErrors[r.key]) ||
        prov.hasConflict ||
        prov.hasUncertainQuality ||
        (st === "skipped" && !r.hasValue)
      );
    })?.key ?? sectionRows[0]!.key;

  const [openSection, setOpenSection] = useState<ProfileSectionKey | null>(
    firstIssueKey
  );

  async function processIncomingFiles(fileList: FileList | File[]) {
    setUploadHintError(null);
    const incoming = Array.from(fileList);
    const remainingSlots = MAX_SNAPSHOTS - snapshots.length;
    if (remainingSlots <= 0) {
      setUploadHintError(`Up to ${MAX_SNAPSHOTS} screenshots are allowed at once.`);
      return;
    }
    const valid: File[] = [];
    for (const raw of incoming.slice(0, remainingSlots)) {
      if (!ACCEPTED_IMAGE_TYPES.has(raw.type)) {
        setUploadHintError("Upload PNG, JPEG, or WebP screenshots only.");
        continue;
      }
      if (raw.size > 12 * 1024 * 1024) {
        setUploadHintError("Choose screenshots smaller than 12 MB before resizing.");
        continue;
      }
      const cleaned = await prepareCleanScreenshot(raw);
      valid.push(cleaned);
    }
    if (valid.length > 0) {
      onAddSnapshots(valid);
    }
  }

  // Allow clipboard screenshot paste anywhere on Step 2
  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === "file" && ACCEPTED_IMAGE_TYPES.has(item.type)) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        event.preventDefault();
        void processIncomingFiles(imageFiles);
      }
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshots.length]);

  const unreadCount = snapshots.filter(
    (s) => s.status === "pending" || s.status === "error"
  ).length;
  const hasConflict = sourceStatus === "mismatch" || Boolean(handleConflictMessage);

  return (
    <div className="space-y-6">
      {/* Step 2 header + source status summary */}
      <Card className="p-5 sm:p-7" elevation="2">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="h-1.5 w-11 rounded-full bg-accent-ink" />
              <span className="h-1.5 w-11 rounded-full bg-accent-ink" />
              <span className="h-1.5 w-11 rounded-full bg-hairline" />
            </div>
            <p className="mt-3 text-xs font-bold text-accent-ink">Step 2 of 3</p>
            <h2 className="mt-1 text-[20px] font-bold tracking-tight text-ink">
              Check &amp; confirm your {labels.name} snapshot
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {statusCopy.detail}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={hasConflict ? "destructive" : "secondary"}>
              {statusCopy.badge}
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBackToIntake}
            >
              <ArrowLeft size={15} /> Change link or target
            </Button>
          </div>
        </div>

        {canonicalLink && (
          <p className="mt-3 rounded-xl bg-surface-subtle/60 px-3.5 py-2.5 text-xs leading-5 text-ink-muted wrap-anywhere">
            <strong className="text-ink">Reference link:</strong> {canonicalLink}
            {linkNote ? ` — ${linkNote}` : ""}
          </p>
        )}

        {handleMatchMessage && !hasConflict && (
          <div className="mt-3">
            <Notice>{handleMatchMessage}</Notice>
          </div>
        )}

        {handleConflictMessage && (
          <div className="mt-3">
            <Notice error>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{handleConflictMessage}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onBackToIntake}
                >
                  Correct link
                </Button>
              </div>
            </Notice>
          </div>
        )}
      </Card>

      {/* Screenshot Upload & Extraction Card (9C) */}
      <Card className="p-5 sm:p-7" elevation="1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-ink">
              Add screenshots (optional, up to {MAX_SNAPSHOTS})
            </h3>
            <p className="mt-1 text-xs leading-5 text-ink-muted">
              Upload, drag and drop, or paste (Ctrl/Cmd+V) PNG, JPEG, or WebP
              captures of your profile header, About, Experience or Projects, and
              Skills. Hide contact details, photos, notifications, salary, and
              other people’s information.
            </p>
          </div>
          <span className="shrink-0 text-xs font-bold tabular-nums text-ink-muted">
            {snapshots.length} / {MAX_SNAPSHOTS}
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          hidden
          multiple
          accept="image/png,image/jpeg,image/webp"
          aria-label="Upload profile screenshots"
          onChange={(e) => {
            if (e.target.files?.length) {
              void processIncomingFiles(e.target.files);
            }
            e.target.value = "";
          }}
        />
        <input
          ref={replaceInputRef}
          type="file"
          hidden
          accept="image/png,image/jpeg,image/webp"
          aria-label="Replace screenshot"
          onChange={async (e) => {
            const next = e.target.files?.[0];
            const targetId = replaceTargetIdRef.current;
            if (next && targetId && ACCEPTED_IMAGE_TYPES.has(next.type)) {
              const cleaned = await prepareCleanScreenshot(next);
              onReplaceSnapshot(targetId, cleaned);
            }
            e.target.value = "";
          }}
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files?.length) {
              void processIncomingFiles(e.dataTransfer.files);
            }
          }}
          className={`mt-4 rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
            dragging
              ? "border-accent-ink bg-accent-tint/40"
              : "border-hairline bg-surface-subtle/40"
          }`}
        >
          <div className="flex flex-col items-center gap-2">
            <Camera size={24} className="text-accent-ink" aria-hidden />
            <p className="text-sm font-semibold text-ink">
              Drop screenshots here or paste from your clipboard
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={snapshots.length >= MAX_SNAPSHOTS}
            >
              <ImagePlus size={16} /> Choose screenshots
            </Button>
          </div>
        </div>

        {(uploadHintError || snapshotError) && (
          <div className="mt-3">
            <Notice error>{uploadHintError || snapshotError}</Notice>
          </div>
        )}

        {snapshots.length > 0 && (
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-hairline bg-surface p-3"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => setZoomedSnap(snap)}
                      aria-label={`Zoom preview of ${snap.label}`}
                      className="group relative size-16 shrink-0 overflow-hidden rounded-lg border border-hairline bg-surface-subtle"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={snap.previewUrl}
                        alt={snap.label}
                        className="size-full object-cover"
                      />
                      <span className="absolute inset-0 grid place-items-center bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <ZoomIn size={16} aria-hidden />
                      </span>
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-ink">
                        {snap.label}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {snap.status === "pending" && "Ready to read"}
                        {snap.status === "reading" && "Reading screenshot…"}
                        {snap.status === "error" && (snap.error || "Read failed")}
                        {snap.status === "done" &&
                          (snap.imageKind === "profile"
                            ? `${snap.excerpts.length} ${
                                snap.excerpts.length === 1
                                  ? "excerpt"
                                  : "excerpts"
                              } found`
                            : `Ignored (${snap.imageKind?.replace("_", " ")})`)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        replaceTargetIdRef.current = snap.id;
                        replaceInputRef.current?.click();
                      }}
                    >
                      <RefreshCw size={14} /> Replace
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveSnapshot(snap.id)}
                      aria-label={`Remove ${snap.label}`}
                    >
                      <Trash2 size={14} /> Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {zoomedSnap && (
              <div className="rounded-xl border border-accent-ink/40 bg-surface-subtle/60 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink">
                    {zoomedSnap.label} preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomedSnap(null)}
                    className="min-h-11 px-2 text-xs font-bold text-accent-ink underline"
                  >
                    Close preview
                  </button>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={zoomedSnap.previewUrl}
                  alt={`Zoomed ${zoomedSnap.label}`}
                  className="max-h-80 w-full rounded-lg border border-hairline object-contain bg-surface"
                />
              </div>
            )}

            <div className="rounded-xl border border-hairline bg-surface-subtle/50 p-3.5">
              <p className="flex items-start gap-2 text-xs leading-5 text-ink-muted">
                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-accent-ink"
                  aria-hidden
                />
                <span>
                  Selected images are resized, stripped of metadata, and sent to
                  Gemini only to transcribe your visible profile text (counts as 1
                  batch review allowance; optional edit advice later is separate).
                  Images stay in page memory only and are never saved.
                </span>
              </p>
              <div className="mt-3">
                <Button
                  type="button"
                  onClick={onReadSnapshots}
                  loading={readingSnapshots}
                  disabled={unreadCount === 0}
                >
                  <Sparkles size={16} />
                  {readingSnapshots
                    ? "Reading screenshots…"
                    : unreadCount > 0
                      ? `Read ${unreadCount} ${unreadCount === 1 ? "screenshot" : "screenshots"}`
                      : "All screenshots read"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Confirm Sections Accordion (opens only first issue by default) */}
      <Card className="p-5 sm:p-7" elevation="1">
        <div className="pb-4">
          <h3 className="text-[20px] font-bold tracking-tight text-ink">
            Confirm sections
          </h3>
          <p className="mt-1 text-xs leading-5 text-ink-muted">
            Review extracted text or paste directly. Sections left skipped stay
            unrated until you supply text or confirm the section is empty.
          </p>
        </div>

        <div className="divide-y divide-hairline border-y border-hairline">
          {sectionRows.map((row) => {
            const isOpen = openSection === row.key;
            const status = draft.sectionStatus[row.key];
            const prov = provenance[row.key];
            const thumbSnap = snapshots.find((s) =>
              prov.sourceIds.includes(s.id)
            );
            const hasErr = Boolean(fieldErrors[row.key]);

            const badgeLabel = hasErr
              ? "Check field"
              : prov.hasConflict
                ? "Conflict"
                : prov.hasUncertainQuality
                  ? "Needs check"
                  : status === "empty"
                    ? "Marked empty"
                    : status === "skipped"
                      ? "Skipped"
                      : row.hasValue
                        ? "Ready"
                        : "Missing";

            return (
              <div key={row.key} className="py-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`confirm-section-${row.key}`}
                  onClick={() => setOpenSection(isOpen ? null : row.key)}
                  className="flex min-h-12 w-full items-center gap-3 py-3 text-left"
                >
                  <span className="min-w-0 flex-1 text-sm font-bold text-ink">
                    {row.label}
                  </span>
                  <Badge
                    variant={
                      hasErr || prov.hasConflict ? "destructive" : "outline"
                    }
                  >
                    {badgeLabel}
                  </Badge>
                  <ChevronDown
                    size={18}
                    aria-hidden
                    className={`shrink-0 text-ink-muted transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    id={`confirm-section-${row.key}`}
                    className="space-y-3 pb-4"
                  >
                    {thumbSnap && (
                      <div className="flex items-start gap-3 rounded-xl border border-hairline bg-surface-subtle/50 p-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumbSnap.previewUrl}
                          alt={`Source thumbnail for ${row.label}`}
                          className="size-14 shrink-0 rounded-lg border border-hairline object-cover"
                        />
                        <div className="min-w-0 text-xs text-ink-muted">
                          <p className="font-bold text-ink">
                            Extracted from {thumbSnap.label}
                          </p>
                          {prov.hasConflict && (
                            <p className="mt-0.5 font-semibold text-danger">
                              Multiple conflicting excerpts were found — keep the
                              accurate version below.
                            </p>
                          )}
                          {prov.hasUncertainQuality && !prov.hasConflict && (
                            <p className="mt-0.5 text-warn">
                              Part of this capture was cropped or unclear — review
                              and complete any missing words.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          { value: "supplied", label: "Include" },
                          { value: "skipped", label: "Skip for now" },
                          { value: "empty", label: "This section is empty" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={status === opt.value}
                          onClick={() => onSectionStatus(row.key, opt.value)}
                          className={
                            status === opt.value
                              ? "min-h-11 rounded-lg bg-accent-tint px-3 text-xs font-bold text-accent-ink ring-1 ring-accent-ink/40"
                              : "min-h-11 rounded-lg border border-hairline bg-surface px-3 text-xs font-semibold text-ink-muted hover:text-ink"
                          }
                        >
                          {opt.label}
                        </button>
                      ))}

                      {row.key === "experience" && (
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-hairline bg-surface-subtle/60 px-3 text-xs font-bold text-ink">
                          <input
                            type="checkbox"
                            checked={draft.useProjects}
                            onChange={(e) =>
                              onDraftChange({ useProjects: e.target.checked })
                            }
                            className="size-4 accent-accent-ink"
                          />
                          <span>Use projects</span>
                        </label>
                      )}
                    </div>

                    {status !== "empty" && (
                      <>
                        {row.key === "headline" && (
                          <Input
                            label={`${labels.headline} text`}
                            maxLength={PROFILE_FIELD_LIMITS.headline}
                            placeholder={labels.headlinePlaceholder}
                            value={draft.headline}
                            error={fieldErrors.headline}
                            onChange={(e) => {
                              onDraftChange({ headline: e.target.value });
                              if (status === "skipped" && e.target.value.trim()) {
                                onSectionStatus("headline", "supplied");
                              }
                            }}
                          />
                        )}
                        {row.key === "about" && (
                          <Textarea
                            label={`${labels.about} text`}
                            rows={4}
                            showCount
                            maxCount={PROFILE_FIELD_LIMITS.about}
                            maxLength={PROFILE_FIELD_LIMITS.about}
                            placeholder={labels.aboutPlaceholder}
                            value={draft.about}
                            error={fieldErrors.about}
                            className="h-32"
                            onChange={(e) => {
                              onDraftChange({ about: e.target.value });
                              if (status === "skipped" && e.target.value.trim()) {
                                onSectionStatus("about", "supplied");
                              }
                            }}
                          />
                        )}
                        {row.key === "skills" && (
                          <Textarea
                            label={`${labels.skills} list`}
                            rows={2}
                            showCount
                            maxCount={PROFILE_FIELD_LIMITS.skills}
                            maxLength={PROFILE_FIELD_LIMITS.skills}
                            placeholder={labels.skillsPlaceholder}
                            value={draft.skills}
                            error={fieldErrors.skills}
                            className="h-24"
                            onChange={(e) => {
                              onDraftChange({ skills: e.target.value });
                              if (status === "skipped" && e.target.value.trim()) {
                                onSectionStatus("skills", "supplied");
                              }
                            }}
                          />
                        )}
                        {row.key === "experience" && (
                          <Textarea
                            label={`${row.label} text`}
                            rows={5}
                            showCount
                            maxCount={PROFILE_FIELD_LIMITS.experience}
                            maxLength={PROFILE_FIELD_LIMITS.experience}
                            placeholder={
                              draft.useProjects
                                ? labels.projectsPlaceholder
                                : labels.experiencePlaceholder
                            }
                            value={draft.experience}
                            error={fieldErrors.experience}
                            className="h-36"
                            onChange={(e) => {
                              onDraftChange({ experience: e.target.value });
                              if (status === "skipped" && e.target.value.trim()) {
                                onSectionStatus("experience", "supplied");
                              }
                            }}
                          />
                        )}
                        {row.key === "preferences" && (
                          <div className="grid gap-4 md:grid-cols-2">
                            <Input
                              label="Desired role"
                              maxLength={PROFILE_FIELD_LIMITS.desiredRole}
                              placeholder="Full Stack Developer"
                              value={draft.desiredRole}
                              error={fieldErrors.desiredRole}
                              onChange={(e) => {
                                onDraftChange({ desiredRole: e.target.value });
                                if (
                                  status === "skipped" &&
                                  e.target.value.trim()
                                ) {
                                  onSectionStatus("preferences", "supplied");
                                }
                              }}
                            />
                            <Input
                              label="Location or remote preference"
                              maxLength={PROFILE_FIELD_LIMITS.locationPreference}
                              placeholder="Bengaluru / Hybrid or Remote"
                              value={draft.locationPreference}
                              error={fieldErrors.locationPreference}
                              onChange={(e) => {
                                onDraftChange({
                                  locationPreference: e.target.value,
                                });
                                if (
                                  status === "skipped" &&
                                  e.target.value.trim()
                                ) {
                                  onSectionStatus("preferences", "supplied");
                                }
                              }}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Optional Job Requirements Extraction & Confirmation (Task B) */}
      {draft.jobDescription.trim().length >= 20 && (
        <Card className="p-5 sm:p-7" elevation="1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-bold text-ink">
                Confirm job requirements (optional)
              </h3>
              <p className="mt-1 text-xs leading-5 text-ink-muted">
                Extract must-have vs. preferred criteria from your job posting,
                adjust priorities, and confirm before freezing the coverage count.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={jobLoading}
              onClick={onExtractJobRequirements}
            >
              <Sparkles size={15} />
              {jobRequirements.length > 0
                ? "Re-extract from posting"
                : "Extract requirements"}
            </Button>
          </div>

          {jobError && (
            <div className="mt-3">
              <Notice error>{jobError}</Notice>
            </div>
          )}

          {jobFlaggedTooMany && (
            <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-warn">
              <AlertTriangle size={15} aria-hidden />
              This posting listed 12+ criteria. Review and keep the most relevant
              requirements below.
            </p>
          )}

          {jobRequirements.length > 0 && (
            <div className="mt-4 space-y-2.5">
              {jobRequirements.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface-subtle/50 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink">{req.label}</p>
                    <p className="mt-0.5 text-ink-muted">
                      Quote: “{req.quote}”
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label={`Priority for ${req.label}`}
                      value={req.priority}
                      onChange={(e) =>
                        onUpdateJobRequirement(req.id, {
                          priority: e.target.value as JobRequirementPriority,
                        })
                      }
                      className="min-h-11 rounded-lg border border-hairline bg-surface px-2.5 text-xs font-bold text-ink"
                    >
                      <option value="required">Required</option>
                      <option value="preferred">Preferred</option>
                      <option value="context">Context</option>
                    </select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${req.label}`}
                      onClick={() => onRemoveJobRequirement(req.id)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-end gap-2 pt-2">
                <div className="min-w-[180px] flex-1">
                  <Input
                    label="Add a criterion"
                    placeholder="e.g. Accessibility testing"
                    value={newCriterionLabel}
                    onChange={(e) => setNewCriterionLabel(e.target.value)}
                  />
                </div>
                <select
                  aria-label="New criterion priority"
                  value={newCriterionPriority}
                  onChange={(e) =>
                    setNewCriterionPriority(
                      e.target.value as JobRequirementPriority
                    )
                  }
                  className="min-h-[46px] rounded-xl border border-[var(--field-edge)] bg-surface px-3 text-sm font-bold text-ink"
                >
                  <option value="required">Required</option>
                  <option value="preferred">Preferred</option>
                  <option value="context">Context</option>
                </select>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (newCriterionLabel.trim().length >= 2) {
                      onAddJobRequirement(
                        newCriterionLabel.trim(),
                        newCriterionPriority
                      );
                      setNewCriterionLabel("");
                    }
                  }}
                >
                  <Plus size={15} /> Add
                </Button>
              </div>

              <label className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-hairline bg-surface px-3.5 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={jobRequirementsConfirmed}
                  onChange={(e) => onConfirmJobRequirements(e.target.checked)}
                  className="size-4 accent-accent-ink"
                />
                <span>
                  <Check size={14} className="mr-1 inline" aria-hidden />
                  Confirm this job criteria list for coverage calculation
                </span>
              </label>
            </div>
          )}
        </Card>
      )}

      {/* Single Primary Action for Step 2 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-5 text-ink-muted">
          Confirming text prepares your rating and edits locally. Nothing is
          published externally.
        </p>
        <Button
          type="button"
          size="lg"
          disabled={hasConflict}
          onClick={onConfirmAndReview}
        >
          Confirm and review <ArrowRight size={18} />
        </Button>
      </div>
    </div>
  );
}

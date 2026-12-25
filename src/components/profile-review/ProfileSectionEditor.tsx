"use client";

import { useState } from "react";
import {
  BriefcaseBusiness,
  Check,
  Copy,
  FileCheck2,
  GitCompareArrows,
  Minus,
  Plus,
} from "lucide-react";
import { WordDiffView } from "@/components/shared/WordDiffView";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  PLATFORM_LABELS,
  PROFILE_FIELD_LIMITS,
  type ProfileReviewDraft,
  type ProfileSectionKey,
  type SavedResumeSummary,
  type SectionStatus,
} from "@/lib/profile-review";

interface ProfileSectionEditorProps {
  draft: ProfileReviewDraft;
  originalDraft: ProfileReviewDraft;
  savedResumes: SavedResumeSummary[];
  fieldErrors: Partial<Record<string, string>>;
  onChange: (patch: Partial<ProfileReviewDraft>) => void;
  onSectionStatus: (section: ProfileSectionKey, status: SectionStatus) => void;
  onReviewScore: () => void;
  onAnnounce: (message: string) => void;
}

const STATUS_OPTIONS: Array<{ value: SectionStatus; label: string }> = [
  { value: "supplied", label: "Include" },
  { value: "skipped", label: "Skip for now" },
  { value: "empty", label: "My profile has no section" },
];

export function ProfileSectionEditor({
  draft,
  originalDraft,
  savedResumes,
  fieldErrors,
  onChange,
  onSectionStatus,
  onReviewScore,
  onAnnounce,
}: ProfileSectionEditorProps) {
  const labels = PLATFORM_LABELS[draft.platform];
  const [jdOpen, setJdOpen] = useState(Boolean(draft.jobDescription.trim()));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [manualCopySection, setManualCopySection] = useState<{
    key: string;
    label: string;
    text: string;
  } | null>(null);
  const [compareOpen, setCompareOpen] = useState<Record<string, boolean>>({});

  async function handleCopy(key: string, label: string, text: string) {
    const clean = text.trim();
    if (!clean) return;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(clean);
      setManualCopySection(null);
      setCopiedKey(key);
      onAnnounce(`${label} copied to clipboard.`);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2200);
    } catch {
      setManualCopySection({ key, label, text: clean });
      onAnnounce(
        `Clipboard blocked. Select and copy ${label} manually from the box below.`
      );
    }
  }

  function renderSectionHeader(
    section: ProfileSectionKey,
    title: string,
    copyText: string,
    originalText: string
  ) {
    const status = draft.sectionStatus[section];
    const hasChanged =
      status === "supplied" &&
      originalText.trim() !== copyText.trim() &&
      Boolean(originalText.trim() || copyText.trim());
    const showingCompare = Boolean(compareOpen[section]);

    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-ink">{title}</span>
            {section === "experience" && (
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-hairline bg-surface-subtle/60 px-2.5 text-xs font-bold text-ink">
                <input
                  type="checkbox"
                  checked={draft.useProjects}
                  onChange={(e) => onChange({ useProjects: e.target.checked })}
                  className="size-4 accent-accent-ink"
                />
                <span>Use projects</span>
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {hasChanged && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setCompareOpen((prev) => ({
                    ...prev,
                    [section]: !prev[section],
                  }))
                }
                aria-expanded={showingCompare}
              >
                <GitCompareArrows size={15} />
                {showingCompare ? "Hide original" : "Compare original"}
              </Button>
            )}
            {status === "supplied" && copyText.trim().length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleCopy(section, title, copyText)}
              >
                {copiedKey === section ? (
                  <>
                    <Check size={15} /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={15} /> Copy section
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        <div
          role="group"
          aria-label={`${title} review status`}
          className="flex flex-wrap gap-1.5"
        >
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              aria-pressed={status === opt.value}
              onClick={() => onSectionStatus(section, opt.value)}
              className={
                status === opt.value
                  ? "min-h-11 rounded-lg bg-accent-tint px-3 text-xs font-bold text-accent-ink ring-1 ring-accent-ink/40"
                  : "min-h-11 rounded-lg border border-hairline bg-surface px-3 text-xs font-semibold text-ink-muted hover:text-ink"
              }
            >
              {opt.label}
            </button>
          ))}
        </div>

        {showingCompare && hasChanged && (
          <div className="rounded-xl border border-hairline bg-surface-subtle/50 p-3">
            <p className="mb-1.5 text-xs font-bold text-ink-muted">
              Original vs. current {title.toLowerCase()}
            </p>
            <WordDiffView before={originalText} after={copyText} />
          </div>
        )}

        {manualCopySection?.key === section && (
          <div className="rounded-xl border border-accent-ink/40 bg-accent-tint/50 p-3">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-ink">
                Clipboard access was blocked — press Ctrl+C / Cmd+C to copy{" "}
                {manualCopySection.label}:
              </p>
              <button
                type="button"
                onClick={() => setManualCopySection(null)}
                className="min-h-11 px-2 text-xs font-bold text-accent-ink underline"
              >
                Close
              </button>
            </div>
            <textarea
              readOnly
              aria-label={`Manual copy text for ${manualCopySection.label}`}
              rows={3}
              value={manualCopySection.text}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-lg border border-hairline bg-surface p-2.5 text-base text-ink"
            />
          </div>
        )}
      </div>
    );
  }

  const ToggleIcon = jdOpen ? Minus : Plus;
  const expTitle = draft.useProjects ? labels.projectsLabel : labels.experience;

  return (
    <Card
      id="profile-sections"
      className="profile-scroll-anchor p-5 sm:p-7"
      elevation="2"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-5">
        <div className="min-w-0">
          <h2 className="text-[20px] font-bold tracking-tight text-ink">
            Paste &amp; edit {labels.name} sections
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Paste plain text from your profile. Do not include phone numbers,
            email addresses, or salary details.
          </p>
        </div>
      </div>

      <div className="grid gap-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Target role"
            required
            maxLength={PROFILE_FIELD_LIMITS.targetRole}
            placeholder="e.g. Frontend Developer"
            value={draft.targetRole}
            error={fieldErrors.targetRole}
            hint="Used to check alignment. Never treated as proof of experience on its own."
            onChange={(e) => onChange({ targetRole: e.target.value })}
          />

          <Select
            label="Confirm facts with a saved resume (optional)"
            value={draft.selectedResumeId ?? ""}
            hint={
              savedResumes.length > 0
                ? "Read-only evidence source. Never modifies your saved resume."
                : "No saved resumes found yet — pasted sections work on their own."
            }
            onChange={(e) =>
              onChange({ selectedResumeId: e.target.value || null })
            }
          >
            <option value="">None — use pasted profile text only</option>
            {savedResumes.map((resume) => (
              <option key={resume.id} value={resume.id}>
                {resume.title}
                {resume.targetRole ? ` (${resume.targetRole})` : ""}
              </option>
            ))}
          </Select>
        </div>

        {draft.selectedResumeId && (
          <p className="flex items-center gap-2 rounded-xl bg-accent-tint/60 px-3.5 py-2.5 text-xs font-semibold text-accent-ink">
            <FileCheck2 size={16} aria-hidden className="shrink-0" />
            Using your selected saved resume strictly to verify skills and roles.
            Your saved resume will not be modified.
          </p>
        )}

        {/* 1. Headline / Resume headline */}
        <div className="space-y-3 border-t border-hairline pt-5">
          {renderSectionHeader(
            "headline",
            labels.headline,
            draft.headline,
            originalDraft.headline
          )}
          {draft.sectionStatus.headline === "supplied" && (
            <Input
              label={`${labels.headline} text`}
              maxLength={PROFILE_FIELD_LIMITS.headline}
              placeholder={labels.headlinePlaceholder}
              value={draft.headline}
              error={fieldErrors.headline}
              hint={
                draft.platform === "linkedin"
                  ? `${draft.headline.trim().length} / 120 recommended characters for a concise single line.`
                  : "Name your confirmed role and core stack."
              }
              onChange={(e) => onChange({ headline: e.target.value })}
            />
          )}
        </div>

        {/* 2. About / Profile summary */}
        <div className="space-y-3 border-t border-hairline pt-5">
          {renderSectionHeader(
            "about",
            labels.about,
            draft.about,
            originalDraft.about
          )}
          {draft.sectionStatus.about === "supplied" && (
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
              onChange={(e) => onChange({ about: e.target.value })}
            />
          )}
        </div>

        {/* 3. Skills / Key skills */}
        <div className="space-y-3 border-t border-hairline pt-5">
          {renderSectionHeader(
            "skills",
            labels.skills,
            draft.skills,
            originalDraft.skills
          )}
          {draft.sectionStatus.skills === "supplied" && (
            <Textarea
              label={`${labels.skills} list`}
              rows={2}
              showCount
              maxCount={PROFILE_FIELD_LIMITS.skills}
              maxLength={PROFILE_FIELD_LIMITS.skills}
              placeholder={labels.skillsPlaceholder}
              value={draft.skills}
              error={fieldErrors.skills}
              hint={
                draft.platform === "naukri"
                  ? "Separate with commas. Place your strongest confirmed target skills in the first three entries."
                  : "Separate with commas. Exact punctuation such as C++, C#, and .NET is preserved."
              }
              className="h-24"
              onChange={(e) => onChange({ skills: e.target.value })}
            />
          )}
        </div>

        {/* 4. Experience or projects */}
        <div className="space-y-3 border-t border-hairline pt-5">
          {renderSectionHeader(
            "experience",
            expTitle,
            draft.experience,
            originalDraft.experience
          )}
          {draft.sectionStatus.experience === "supplied" && (
            <Textarea
              label={`${expTitle} text`}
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
              className="h-40"
              onChange={(e) => onChange({ experience: e.target.value })}
            />
          )}
        </div>

        {/* 5. Naukri Desired role & location/remote preference */}
        {draft.platform === "naukri" && (
          <div className="space-y-3 border-t border-hairline pt-5">
            {renderSectionHeader(
              "preferences",
              labels.roleFocusArea,
              [draft.desiredRole.trim(), draft.locationPreference.trim()]
                .filter(Boolean)
                .join(" | "),
              [
                originalDraft.desiredRole.trim(),
                originalDraft.locationPreference.trim(),
              ]
                .filter(Boolean)
                .join(" | ")
            )}
            {draft.sectionStatus.preferences === "supplied" && (
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="Desired role"
                  maxLength={PROFILE_FIELD_LIMITS.desiredRole}
                  placeholder="e.g. Full Stack Developer"
                  value={draft.desiredRole}
                  error={fieldErrors.desiredRole}
                  onChange={(e) => onChange({ desiredRole: e.target.value })}
                />
                <Input
                  label="Location or remote preference"
                  maxLength={PROFILE_FIELD_LIMITS.locationPreference}
                  placeholder="e.g. Bengaluru / Hybrid or Remote"
                  value={draft.locationPreference}
                  error={fieldErrors.locationPreference}
                  onChange={(e) =>
                    onChange({ locationPreference: e.target.value })
                  }
                />
              </div>
            )}
          </div>
        )}

        {/* Optional Job Description for wording ideas */}
        <div className="border-t border-hairline pt-3">
          <button
            type="button"
            aria-expanded={jdOpen}
            aria-controls="profile-jd-field"
            onClick={() => setJdOpen((prev) => !prev)}
            className="flex min-h-12 w-full items-center gap-2 text-left text-sm font-bold text-ink"
          >
            <BriefcaseBusiness size={18} aria-hidden className="shrink-0" />
            <span>
              {draft.jobDescription.trim()
                ? "Target job description"
                : "Add job description"}
            </span>
            <span className="text-xs font-semibold text-ink-muted">
              Optional · For wording ideas only
            </span>
            <ToggleIcon size={18} aria-hidden className="ml-auto shrink-0" />
          </button>
          <div id="profile-jd-field" hidden={!jdOpen} className="pt-3">
            <Textarea
              label="Optional job description"
              rows={4}
              showCount
              maxCount={PROFILE_FIELD_LIMITS.jobDescription}
              maxLength={PROFILE_FIELD_LIMITS.jobDescription}
              placeholder="Paste a target job description to surface wording ideas without changing your Resumix profile score."
              value={draft.jobDescription}
              error={fieldErrors.jobDescription}
              className="h-36"
              onChange={(e) => onChange({ jobDescription: e.target.value })}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-5">
          <p className="text-xs leading-5 text-ink-muted">
            Score updates live as you edit. Click Review score to validate and
            jump back to your summary.
          </p>
          <Button type="button" size="lg" onClick={onReviewScore}>
            Review score
          </Button>
        </div>
      </div>
    </Card>
  );
}

"use client";

import { useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Camera,
  ChevronDown,
  FileText,
  PenLine,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  PLATFORM_LABELS,
  PROFILE_FIELD_LIMITS,
  type ProfilePlatform,
  type SavedResumeSummary,
} from "@/lib/profile-review";

interface ProfileIntakeStepProps {
  platform: ProfilePlatform;
  profileUrl: string;
  targetRole: string;
  jobDescription: string;
  selectedResumeId: string | null;
  savedResumes: SavedResumeSummary[];
  urlError: string | null;
  roleError: string | null;
  onProfileUrlChange: (value: string) => void;
  onTargetRoleChange: (value: string) => void;
  onJobDescriptionChange: (value: string) => void;
  onSelectResume: (id: string | null) => void;
  onCheckLink: () => void;
  onUseScreenshots: () => void;
  onEnterManually: () => void;
  onTrySample: () => void;
}

export function ProfileIntakeStep({
  platform,
  profileUrl,
  targetRole,
  jobDescription,
  selectedResumeId,
  savedResumes,
  urlError,
  roleError,
  onProfileUrlChange,
  onTargetRoleChange,
  onJobDescriptionChange,
  onSelectResume,
  onCheckLink,
  onUseScreenshots,
  onEnterManually,
  onTrySample,
}: ProfileIntakeStepProps) {
  const labels = PLATFORM_LABELS[platform];
  const [jdOpen, setJdOpen] = useState(Boolean(jobDescription.trim()));
  const [resumeOpen, setResumeOpen] = useState(Boolean(selectedResumeId));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-7">
      <Card className="p-5 sm:p-8" elevation="2">
        {/* Step indicator matching reference snapshot */}
        <div className="mb-5">
          <div className="flex items-center gap-2" aria-hidden="true">
            <span className="h-1.5 w-11 rounded-full bg-accent-ink" />
            <span className="h-1.5 w-11 rounded-full bg-hairline" />
            <span className="h-1.5 w-11 rounded-full bg-hairline" />
          </div>
          <p className="mt-3 text-xs font-bold text-accent-ink">Step 1 of 3</p>
          <h2 className="mt-1 text-[20px] font-bold tracking-tight text-ink">
            Start with your profile link
          </h2>
        </div>

        <div className="space-y-4">
          <Input
            label={`${labels.name} profile link`}
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder={
              platform === "linkedin"
                ? "https://www.linkedin.com/in/your-handle"
                : "https://www.naukri.com/..."
            }
            value={profileUrl}
            error={urlError ?? undefined}
            hint={
              platform === "linkedin"
                ? "Checked locally in your browser. Never scraped or sent to an AI model."
                : "Saved as a local reference only. Screenshots or pasted sections power the Naukri review."
            }
            onChange={(e) => onProfileUrlChange(e.target.value)}
          />

          <Input
            label="Target role"
            required
            maxLength={PROFILE_FIELD_LIMITS.targetRole}
            placeholder={
              platform === "linkedin"
                ? "Frontend Developer"
                : "Full Stack Developer"
            }
            value={targetRole}
            error={roleError ?? undefined}
            onChange={(e) => onTargetRoleChange(e.target.value)}
          />

          {/* Collapsible optional Target job description */}
          <div className="rounded-xl border border-hairline bg-surface-subtle/50 px-3.5 py-1">
            <button
              type="button"
              aria-expanded={jdOpen}
              aria-controls="intake-jd-panel"
              onClick={() => setJdOpen((prev) => !prev)}
              className="flex min-h-12 w-full items-center gap-2 text-left text-sm font-bold text-ink"
            >
              <BriefcaseBusiness size={17} aria-hidden className="shrink-0" />
              <span>Target job description</span>
              <span className="text-xs font-semibold text-ink-muted">
                {jobDescription.trim() ? "Added" : "Optional"}
              </span>
              <ChevronDown
                size={18}
                aria-hidden
                className={`ml-auto shrink-0 text-ink-muted transition-transform ${
                  jdOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <div id="intake-jd-panel" hidden={!jdOpen} className="pb-3.5 pt-1">
              <Textarea
                label="Job description text"
                rows={4}
                showCount
                maxCount={PROFILE_FIELD_LIMITS.jobDescription}
                maxLength={PROFILE_FIELD_LIMITS.jobDescription}
                placeholder="Paste the target job posting to check requirement coverage and focus edits."
                value={jobDescription}
                className="h-32"
                onChange={(e) => onJobDescriptionChange(e.target.value)}
              />
            </div>
          </div>

          {/* Collapsible optional Saved resume */}
          <div className="rounded-xl border border-hairline bg-surface-subtle/50 px-3.5 py-1">
            <button
              type="button"
              aria-expanded={resumeOpen}
              aria-controls="intake-resume-panel"
              onClick={() => setResumeOpen((prev) => !prev)}
              className="flex min-h-12 w-full items-center gap-2 text-left text-sm font-bold text-ink"
            >
              <FileText size={17} aria-hidden className="shrink-0" />
              <span>Use saved resume</span>
              <span className="text-xs font-semibold text-ink-muted">
                {selectedResumeId ? "Selected" : "Optional"}
              </span>
              <ChevronDown
                size={18}
                aria-hidden
                className={`ml-auto shrink-0 text-ink-muted transition-transform ${
                  resumeOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <div id="intake-resume-panel" hidden={!resumeOpen} className="pb-3.5 pt-1">
              <Select
                label="Saved resume for fact confirmation"
                value={selectedResumeId ?? ""}
                hint={
                  savedResumes.length > 0
                    ? "Read-only evidence source. Never modifies your saved resume or counts as visible profile coverage."
                    : "No saved resumes yet — screenshots and pasted sections work on their own."
                }
                onChange={(e) => onSelectResume(e.target.value || null)}
              >
                <option value="">None — use profile sections only</option>
                {savedResumes.map((resume) => (
                  <option key={resume.id} value={resume.id}>
                    {resume.title}
                    {resume.targetRole ? ` (${resume.targetRole})` : ""}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Primary action + calm secondary options */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="button" size="lg" onClick={onCheckLink}>
              Check profile link <ArrowRight size={18} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={onUseScreenshots}
              className="text-accent-ink"
            >
              <Camera size={16} /> Upload screenshots instead
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline pt-4 text-sm">
            <button
              type="button"
              onClick={onEnterManually}
              className="inline-flex min-h-11 items-center gap-1.5 font-bold text-ink-muted transition-colors hover:text-accent-ink"
            >
              <PenLine size={15} aria-hidden /> Enter text manually
            </button>
            <button
              type="button"
              onClick={onTrySample}
              className="inline-flex min-h-11 items-center gap-1.5 font-bold text-accent-ink transition-colors hover:underline"
            >
              <Sparkles size={15} aria-hidden /> Try a sample
            </button>
          </div>
        </div>
      </Card>

      {/* Right Navy How-it-works Card matching reference snapshot */}
      <Card
        className="profile-score-banner overflow-hidden border-0 p-6 text-white sm:p-7"
        elevation="2"
      >
        <h2 className="text-[20px] font-bold tracking-tight text-white">
          How it works
        </h2>
        <ol className="mt-5 space-y-5">
          <li className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d6fa70] text-sm font-bold text-[#101d37]"
            >
              1
            </span>
            <div>
              <h3 className="text-[15px] font-bold text-white">Check the link</h3>
              <p className="mt-1 text-sm leading-relaxed text-blue-100">
                Check the profile address and choose a target job.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10 text-sm font-bold text-white"
            >
              2
            </span>
            <div>
              <h3 className="text-[15px] font-bold text-white">
                Confirm the snapshot
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-blue-100">
                Review the text from your screenshots. Fill in only what’s missing.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10 text-sm font-bold text-white"
            >
              3
            </span>
            <div>
              <h3 className="text-[15px] font-bold text-white">
                See what to change
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-blue-100">
                Compare the rating and job requirements, then approve each edit.
              </p>
            </div>
          </li>
        </ol>
      </Card>
    </div>
  );
}

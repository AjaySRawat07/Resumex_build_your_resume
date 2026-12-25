import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { TARGET_ROLE_SUGGESTIONS } from "@/config/onboarding";
import { useGuestResumeStore } from "@/store/useGuestResumeStore";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function RoleFields() {
  const { targetRole, setTargetRole, jobDescription, setJobDescription, selectPersonaByRole } =
    useGuestResumeStore();
  const [more, setMore] = useState(false);
  const [showJob, setShowJob] = useState<boolean>();
  const expanded = showJob ?? Boolean(jobDescription);
  const roles = more ? TARGET_ROLE_SUGGESTIONS : TARGET_ROLE_SUGGESTIONS.slice(0, 5);
  return (
    <div className="rounded-2xl border border-hairline bg-surface p-4 shadow-e2 sm:p-7 [&_label]:text-sm">
      <Input
        label="Target role"
        value={targetRole}
        placeholder="Enter a job title"
        onChange={(e) => setTargetRole(e.target.value)}
      />
      <p className="mt-5 mb-2 text-sm text-ink-muted">
        Choosing a sample replaces the local draft.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {roles.map((role) => (
          <button
            type="button"
            key={role}
            aria-pressed={targetRole === role}
            onClick={() => selectPersonaByRole(role)}
            className="min-h-11 rounded-xl border border-hairline px-2 py-1 text-sm font-semibold text-balance hover:border-accent-ink aria-pressed:border-accent-ink aria-pressed:bg-accent-tint aria-pressed:text-accent-ink"
          >
            {role}
          </button>
        ))}
        <button
          type="button"
          className="flex min-h-11 items-center justify-center gap-1 rounded-xl px-1 text-sm font-bold text-accent-ink hover:bg-accent-tint aria-expanded:col-span-2"
          aria-expanded={more}
          onClick={() => setMore(!more)}
        >
          {more ? "Show fewer" : "More roles"}
          <ChevronDown aria-hidden size={16} className={more ? "rotate-180" : ""} />
        </button>
      </div>
      <div className="mt-5 border-t border-hairline pt-3">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setShowJob(!expanded)}
          className="flex min-h-11 w-full items-center gap-2 text-left text-sm font-bold"
        >
          {expanded ? <ChevronDown size={18} /> : <Plus size={18} />}
          Job description <span className="font-medium text-ink-muted">Optional</span>
        </button>
        {expanded && (
          <Textarea
            label="Target job description"
            showCount
            rows={5}
            maxLength={50000}
            maxCount={50000}
            className="h-40"
            wrapperClassName="mt-2 [&_label]:sr-only"
            placeholder="Paste the job posting"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
          />
        )}
      </div>
    </div>
  );
}

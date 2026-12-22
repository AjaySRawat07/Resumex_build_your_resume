"use client";

import {
  Briefcase,
  FileText,
  FolderGit2,
  GraduationCap,
  ScanLine,
  SlidersHorizontal,
  User,
  Wrench,
} from "lucide-react";
import { EDITOR_SECTIONS } from "@/config/navigation";
import type { EditorTabMode } from "@/components/editor/types";
import { cn } from "cn";

const icons = {
  profile: User,
  summary: FileText,
  experience: Briefcase,
  projects: FolderGit2,
  skills: Wrench,
  education: GraduationCap,
  design: SlidersHorizontal,
  "jd-match": ScanLine,
};
const sections = [
  ...EDITOR_SECTIONS,
  { id: "design", label: "Design & layout" },
  { id: "jd-match", label: "Job match" },
] as const;

type Props = { active: EditorTabMode; onSelect: (id: EditorTabMode) => void };

export function AppSidebar({ active, onSelect }: Props) {
  return (
    <nav
      aria-label="Resume sections"
      className="hidden overflow-y-auto border-r border-hairline bg-surface px-3 py-5 lg:block print:hidden"
    >
      {sections.map(({ id, label }) => {
        const Icon = icons[id];
        return (
          <div key={id} className={id === "design" ? "mt-4 border-t border-hairline pt-4" : ""}>
            <button
              type="button"
              onClick={() => onSelect(id)}
              aria-pressed={active === id}
              className={cn(
                "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition-colors",
                active === id
                  ? "bg-accent-tint text-accent-ink"
                  : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
              )}
            >
              <Icon size={18} aria-hidden />
              {label}
            </button>
          </div>
        );
      })}
    </nav>
  );
}

export function SectionPicker({ active, onSelect }: Props) {
  return (
    <select
      aria-label="Resume section"
      value={active}
      onChange={(e) => onSelect(e.target.value as EditorTabMode)}
      className="mb-4 h-12 w-full rounded-xl border border-hairline bg-surface px-3 text-base font-bold text-ink lg:hidden"
    >
      {sections
        .filter((s) => s.id !== "jd-match")
        .map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
    </select>
  );
}

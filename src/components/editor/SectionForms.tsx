"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  BulletRewriteOption,
  SuggestedSkillGroup,
} from "@/actions/ai";
import {
  enhanceBulletAction,
  generateSummaryAction,
  suggestSkillsAction,
} from "@/actions/ai";
import type { ResumeData } from "@/types/resume";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import type { EditorTabMode } from "@/components/editor/types";

interface SectionFormsProps {
  mode: "cloud" | "guest";
  activeSection: Exclude<EditorTabMode, "jd-match">;
  data: ResumeData;
  targetRole: string;
  jobDescription: string;
  onChange: (next: ResumeData) => void;
  onJumpToJdMatch: () => void;
}

function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function SectionForms({
  mode,
  activeSection,
  data,
  targetRole,
  jobDescription,
  onChange,
  onJumpToJdMatch,
}: SectionFormsProps) {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [showPhotoUrlInput, setShowPhotoUrlInput] = useState(false);

  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryOptions, setSummaryOptions] = useState<string[]>([]);

  const [skillsLoading, setSkillsLoading] = useState(false);
  const [suggestedGroups, setSuggestedGroups] = useState<SuggestedSkillGroup[]>(
    []
  );
  const [newSkillByGroup, setNewSkillByGroup] = useState<Record<string, string>>(
    {}
  );

  const [polishingBulletKey, setPolishingBulletKey] = useState<string | null>(
    null
  );
  const [bulletOptionsMap, setBulletOptionsMap] = useState<
    Record<string, BulletRewriteOption[]>
  >({});

  const handleGenerateSummary = async () => {
    setSummaryLoading(true);
    const res = await generateSummaryAction({
      resumeData: data,
      targetRole: targetRole || data.personalInfo.role || "Software Engineer",
      jobDescription: jobDescription || undefined,
    });
    setSummaryLoading(false);

    if (!res.ok) {
      toast.error("AI Summary failed", { description: res.error });
      return;
    }

    setSummaryOptions(res.summaries);
    toast.success("Generated 2 ATS-ready summaries");
  };

  const handleSuggestSkills = async () => {
    setSkillsLoading(true);
    const res = await suggestSkillsAction({
      resumeData: data,
      targetRole: targetRole || data.personalInfo.role || "Software Engineer",
      jobDescription: jobDescription || undefined,
    });
    setSkillsLoading(false);

    if (!res.ok) {
      toast.error("Skill suggestion failed", { description: res.error });
      return;
    }

    setSuggestedGroups(res.groups);
    toast.success("Role-relevant skill suggestions ready");
  };

  const handlePolishBullet = async (
    bulletKey: string,
    bulletText: string
  ) => {
    if (!bulletText.trim()) {
      toast.error("Write a short bullet draft first before polishing.");
      return;
    }
    setPolishingBulletKey(bulletKey);
    const res = await enhanceBulletAction({
      bullet: bulletText,
      role: targetRole || data.personalInfo.role || "Software Engineer",
      jobDescription: jobDescription || undefined,
    });
    setPolishingBulletKey(null);

    if (!res.ok) {
      toast.error("AI Polish failed", { description: res.error });
      return;
    }

    setBulletOptionsMap((prev) => ({
      ...prev,
      [bulletKey]: res.rewrites,
    }));
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    return copy;
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please choose a PNG, JPG, or WebP image.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      toast.error("Photo must be smaller than 4 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // Center-crop square avatar for crisp circular rendering
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const compactDataUrl = canvas.toDataURL("image/jpeg", 0.85);
        onChange({
          ...data,
          personalInfo: {
            ...data.personalInfo,
            avatarUrl: compactDataUrl,
          },
        });
        toast.success("Profile photo updated");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const initials = (data.personalInfo.fullName || "RS")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-4">
      {activeSection === "profile" && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card">
          <div className="mb-4 flex items-center justify-between border-b border-zinc-200/80 pb-3 dark:border-zinc-800">
            <h2 className="text-[16px] font-bold text-[#0F172A] dark:text-white">
              Personal Profile
            </h2>
            <button
              type="button"
              onClick={onJumpToJdMatch}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" />
              JD Match
            </button>
          </div>

          {/* Optional Photo Upload / URL Control for Photo CV Templates */}
          <div className="mb-4 rounded-xl border border-zinc-200/80 bg-[#FAF9F6]/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoUpload}
              className="sr-only"
              aria-label="Upload profile photo"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {data.personalInfo.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.personalInfo.avatarUrl}
                    alt={data.personalInfo.fullName || "Profile"}
                    className="h-11 w-11 rounded-full border border-zinc-200 object-cover dark:border-zinc-700"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-indigo-200 bg-[#EEF2FF] text-xs font-bold text-[#4F46E5] dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {initials || "RS"}
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                    Resume Photo{" "}
                    <span className="font-normal text-zinc-500">
                      (Optional · Photo CVs)
                    </span>
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Shown cleanly in Photo CV layouts; initials fallback if blank.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => photoInputRef.current?.click()}
                  className="h-8 cursor-pointer rounded-lg border-zinc-200 bg-white px-2.5 text-xs font-semibold text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-slate-200"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Upload
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowPhotoUrlInput((v) => !v)}
                  className="h-8 cursor-pointer rounded-lg px-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  URL
                </Button>
                {data.personalInfo.avatarUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label="Remove photo"
                    onClick={() =>
                      onChange({
                        ...data,
                        personalInfo: {
                          ...data.personalInfo,
                          avatarUrl: undefined,
                        },
                      })
                    }
                    className="h-8 cursor-pointer rounded-lg px-2 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {showPhotoUrlInput && (
              <div className="mt-2.5">
                <Input
                  value={data.personalInfo.avatarUrl ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      personalInfo: {
                        ...data.personalInfo,
                        avatarUrl: e.target.value.trim() || undefined,
                      },
                    })
                  }
                  placeholder="https://example.com/headshot.jpg"
                  className="h-8.5 rounded-lg border-zinc-200 bg-white text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
            )}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {(
              [
                ["fullName", "Full Name"],
                ["role", "Target Role / Title"],
                ["email", "Email"],
                ["phone", "Phone"],
                ["location", "Location"],
                ["linkedin", "LinkedIn"],
                ["github", "GitHub"],
                ["portfolio", "Portfolio / Website"],
              ] as const
            ).map(([field, label]) => (
              <div key={field} className="space-y-1">
                <label className="text-[11.5px] font-semibold text-zinc-600 dark:text-zinc-400">
                  {label}
                </label>
                <Input
                  value={data.personalInfo[field]}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      personalInfo: {
                        ...data.personalInfo,
                        [field]: e.target.value,
                      },
                    })
                  }
                  className="h-9.5 rounded-xl border-zinc-200/90 bg-[#FAF9F6]/60 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSection === "summary" && (
        <div className="space-y-4 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3 dark:border-zinc-800">
            <h2 className="text-[16px] font-bold text-[#0F172A] dark:text-white">
              Professional Summary
            </h2>
            {mode === "cloud" ? (
              <Button
                type="button"
                size="sm"
                onClick={handleGenerateSummary}
                disabled={summaryLoading}
                className="h-8.5 cursor-pointer rounded-lg bg-[#4F46E5] px-3.5 text-xs font-semibold text-white hover:bg-[#4338CA]"
              >
                {summaryLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                AI Generate Summary
              </Button>
            ) : (
              <GuestActionGate>
                <Button
                  type="button"
                  size="sm"
                  className="h-8.5 cursor-pointer rounded-lg bg-[#4F46E5] px-3.5 text-xs font-semibold text-white hover:bg-[#4338CA]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Generate Summary
                </Button>
              </GuestActionGate>
            )}
          </div>

          <Textarea
            rows={5}
            value={data.summary}
            onChange={(e) => onChange({ ...data, summary: e.target.value })}
            placeholder="Write a concise 2-3 sentence summary grounded in your impact..."
            className="resize-none rounded-xl border-zinc-200/90 bg-[#FAF9F6]/60 text-[13px] leading-relaxed dark:border-zinc-700 dark:bg-zinc-900"
          />

          {summaryOptions.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-bold text-[#0F172A] dark:text-white">
                AI Summary Options (click to apply):
              </p>
              {summaryOptions.map((option, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onChange({ ...data, summary: option });
                    toast.success("Summary applied");
                  }}
                  className="w-full cursor-pointer rounded-xl border border-emerald-200 bg-[#ECFDF5]/80 p-3 text-left text-xs leading-relaxed text-emerald-950 transition-colors hover:bg-[#D1FAE5]/70 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {activeSection === "experience" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#0F172A] dark:text-white">
              Work Experience ({data.experience.length})
            </h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                onChange({
                  ...data,
                  experience: [
                    ...data.experience,
                    {
                      id: createId("exp"),
                      company: "New Company",
                      role: targetRole || "Software Engineer",
                      location: "Remote",
                      startDate: "2024",
                      endDate: "Present",
                      bullets: [
                        "Delivered feature improvements impacting key user conversion workflows.",
                      ],
                    },
                  ],
                })
              }
              className="h-8.5 cursor-pointer rounded-lg border-zinc-200 bg-white text-xs font-semibold shadow-2xs dark:border-zinc-700 dark:bg-zinc-900"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Role
            </Button>
          </div>

          {data.experience.map((exp, expIdx) => (
            <div
              key={exp.id}
              className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-4.5 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-zinc-400">
                  Role #{expIdx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Move experience up"
                    disabled={expIdx === 0}
                    onClick={() =>
                      onChange({
                        ...data,
                        experience: moveItem(data.experience, expIdx, -1),
                      })
                    }
                    className="cursor-pointer rounded p-1 text-zinc-500 hover:bg-zinc-100 disabled:opacity-35 dark:hover:bg-zinc-800"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move experience down"
                    disabled={expIdx === data.experience.length - 1}
                    onClick={() =>
                      onChange({
                        ...data,
                        experience: moveItem(data.experience, expIdx, 1),
                      })
                    }
                    className="cursor-pointer rounded p-1 text-zinc-500 hover:bg-zinc-100 disabled:opacity-35 dark:hover:bg-zinc-800"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove experience"
                    onClick={() =>
                      onChange({
                        ...data,
                        experience: data.experience.filter(
                          (item) => item.id !== exp.id
                        ),
                      })
                    }
                    className="cursor-pointer rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  value={exp.role}
                  placeholder="Role Title"
                  onChange={(e) => {
                    const updated = data.experience.map((item) =>
                      item.id === exp.id
                        ? { ...item, role: e.target.value }
                        : item
                    );
                    onChange({ ...data, experience: updated });
                  }}
                  className="h-9 rounded-lg text-xs font-semibold"
                />
                <Input
                  value={exp.company}
                  placeholder="Company"
                  onChange={(e) => {
                    const updated = data.experience.map((item) =>
                      item.id === exp.id
                        ? { ...item, company: e.target.value }
                        : item
                    );
                    onChange({ ...data, experience: updated });
                  }}
                  className="h-9 rounded-lg text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={exp.startDate}
                    placeholder="Start"
                    onChange={(e) => {
                      const updated = data.experience.map((item) =>
                        item.id === exp.id
                          ? { ...item, startDate: e.target.value }
                          : item
                      );
                      onChange({ ...data, experience: updated });
                    }}
                    className="h-9 rounded-lg text-xs"
                  />
                  <Input
                    value={exp.endDate}
                    placeholder="End"
                    onChange={(e) => {
                      const updated = data.experience.map((item) =>
                        item.id === exp.id
                          ? { ...item, endDate: e.target.value }
                          : item
                      );
                      onChange({ ...data, experience: updated });
                    }}
                    className="h-9 rounded-lg text-xs"
                  />
                </div>
                <Input
                  value={exp.location}
                  placeholder="Location"
                  onChange={(e) => {
                    const updated = data.experience.map((item) =>
                      item.id === exp.id
                        ? { ...item, location: e.target.value }
                        : item
                    );
                    onChange({ ...data, experience: updated });
                  }}
                  className="h-9 rounded-lg text-xs"
                />
              </div>

              {/* Bullets + Inline AI Polish */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-bold text-zinc-600 dark:text-zinc-400">
                    Impact Bullets
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = data.experience.map((item) =>
                        item.id === exp.id
                          ? { ...item, bullets: [...item.bullets, ""] }
                          : item
                      );
                      onChange({ ...data, experience: updated });
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#4F46E5] hover:underline"
                  >
                    <Plus className="h-3 w-3" />
                    Add Bullet
                  </button>
                </div>

                {exp.bullets.map((bullet, bIdx) => {
                  const bulletKey = `${exp.id}-${bIdx}`;
                  const options = bulletOptionsMap[bulletKey];
                  const isLoading = polishingBulletKey === bulletKey;

                  return (
                    <div key={bulletKey} className="space-y-1.5">
                      <div className="flex items-start gap-1.5">
                        <Textarea
                          rows={2}
                          value={bullet}
                          onChange={(e) => {
                            const updated = data.experience.map((item) =>
                              item.id === exp.id
                                ? {
                                    ...item,
                                    bullets: item.bullets.map((b, i) =>
                                      i === bIdx ? e.target.value : b
                                    ),
                                  }
                                : item
                            );
                            onChange({ ...data, experience: updated });
                          }}
                          className="min-h-14 flex-1 resize-none rounded-xl border-zinc-200/90 bg-[#FAF9F6]/60 text-xs leading-relaxed dark:border-zinc-700 dark:bg-zinc-900"
                        />
                        <div className="flex flex-col gap-1">
                          {mode === "cloud" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isLoading}
                              onClick={() =>
                                handlePolishBullet(bulletKey, bullet)
                              }
                              className="h-7 cursor-pointer rounded-lg border-[#4F46E5]/30 bg-[#EEF2FF]/70 px-2 text-[11px] font-semibold text-[#4F46E5] hover:bg-[#EEF2FF]"
                            >
                              {isLoading ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Sparkles className="h-3 w-3" />
                              )}
                              AI Polish
                            </Button>
                          ) : (
                            <GuestActionGate>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 cursor-pointer rounded-lg border-[#4F46E5]/30 bg-[#EEF2FF]/70 px-2 text-[11px] font-semibold text-[#4F46E5] hover:bg-[#EEF2FF]"
                              >
                                <Sparkles className="h-3 w-3" />
                                AI Polish
                              </Button>
                            </GuestActionGate>
                          )}
                          <button
                            type="button"
                            aria-label="Delete bullet"
                            onClick={() => {
                              const updated = data.experience.map((item) =>
                                item.id === exp.id
                                  ? {
                                      ...item,
                                      bullets: item.bullets.filter(
                                        (_, i) => i !== bIdx
                                      ),
                                    }
                                  : item
                              );
                              onChange({ ...data, experience: updated });
                            }}
                            className="cursor-pointer self-end rounded p-1 text-zinc-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {options && options.length > 0 && (
                        <div className="space-y-1.5 rounded-xl border border-emerald-200/80 bg-[#ECFDF5]/60 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                          <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                            Select AI Rewrite to Apply:
                          </p>
                          {options.map((opt) => (
                            <button
                              key={opt.tone}
                              type="button"
                              onClick={() => {
                                const updated = data.experience.map((item) =>
                                  item.id === exp.id
                                    ? {
                                        ...item,
                                        bullets: item.bullets.map((b, i) =>
                                          i === bIdx ? opt.text : b
                                        ),
                                      }
                                    : item
                                );
                                onChange({ ...data, experience: updated });
                                setBulletOptionsMap((prev) => {
                                  const copy = { ...prev };
                                  delete copy[bulletKey];
                                  return copy;
                                });
                                toast.success(`Applied ${opt.tone} rewrite`);
                              }}
                              className="block w-full cursor-pointer rounded-lg border border-emerald-200/80 bg-white px-2.5 py-1.5 text-left text-[11.5px] text-slate-800 transition-colors hover:border-[#4F46E5] hover:bg-[#EEF2FF]/40 dark:border-emerald-900 dark:bg-zinc-900 dark:text-zinc-200"
                            >
                              <span className="mr-1.5 rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                {opt.tone}
                              </span>
                              {opt.text}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeSection === "projects" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#0F172A] dark:text-white">
              Projects ({data.projects.length})
            </h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                onChange({
                  ...data,
                  projects: [
                    ...data.projects,
                    {
                      id: createId("proj"),
                      name: "New Project",
                      techStack: "TypeScript, Next.js",
                      link: "github.com/username/project",
                      bullets: [
                        "Built end-to-end feature solving a real workflow bottleneck.",
                      ],
                    },
                  ],
                })
              }
              className="h-8.5 cursor-pointer rounded-lg border-zinc-200 bg-white text-xs font-semibold shadow-2xs dark:border-zinc-700 dark:bg-zinc-900"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Project
            </Button>
          </div>

          {data.projects.map((proj, pIdx) => (
            <div
              key={proj.id}
              className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-4.5 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold text-zinc-400">
                  Project #{pIdx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Move project up"
                    disabled={pIdx === 0}
                    onClick={() =>
                      onChange({
                        ...data,
                        projects: moveItem(data.projects, pIdx, -1),
                      })
                    }
                    className="cursor-pointer rounded p-1 text-zinc-500 hover:bg-zinc-100 disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move project down"
                    disabled={pIdx === data.projects.length - 1}
                    onClick={() =>
                      onChange({
                        ...data,
                        projects: moveItem(data.projects, pIdx, 1),
                      })
                    }
                    className="cursor-pointer rounded p-1 text-zinc-500 hover:bg-zinc-100 disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove project"
                    onClick={() =>
                      onChange({
                        ...data,
                        projects: data.projects.filter((p) => p.id !== proj.id),
                      })
                    }
                    className="cursor-pointer rounded p-1 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  value={proj.name}
                  placeholder="Project Name"
                  onChange={(e) => {
                    const updated = data.projects.map((p) =>
                      p.id === proj.id ? { ...p, name: e.target.value } : p
                    );
                    onChange({ ...data, projects: updated });
                  }}
                  className="h-9 rounded-lg text-xs font-semibold"
                />
                <Input
                  value={proj.techStack}
                  placeholder="Tech Stack"
                  onChange={(e) => {
                    const updated = data.projects.map((p) =>
                      p.id === proj.id ? { ...p, techStack: e.target.value } : p
                    );
                    onChange({ ...data, projects: updated });
                  }}
                  className="h-9 rounded-lg text-xs"
                />
              </div>
              <Input
                value={proj.link}
                placeholder="Project URL"
                onChange={(e) => {
                  const updated = data.projects.map((p) =>
                    p.id === proj.id ? { ...p, link: e.target.value } : p
                  );
                  onChange({ ...data, projects: updated });
                }}
                className="h-9 rounded-lg text-xs"
              />

              {proj.bullets.map((bullet, bIdx) => {
                const bulletKey = `${proj.id}-${bIdx}`;
                const options = bulletOptionsMap[bulletKey];
                const isLoading = polishingBulletKey === bulletKey;

                return (
                  <div key={bulletKey} className="space-y-1.5">
                    <div className="flex items-start gap-1.5">
                      <Textarea
                        rows={2}
                        value={bullet}
                        onChange={(e) => {
                          const updated = data.projects.map((item) =>
                            item.id === proj.id
                              ? {
                                  ...item,
                                  bullets: item.bullets.map((b, i) =>
                                    i === bIdx ? e.target.value : b
                                  ),
                                }
                              : item
                          );
                          onChange({ ...data, projects: updated });
                        }}
                        className="min-h-14 flex-1 resize-none rounded-xl border-zinc-200/90 bg-[#FAF9F6]/60 text-xs"
                      />
                      {mode === "cloud" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isLoading}
                          onClick={() => handlePolishBullet(bulletKey, bullet)}
                          className="h-7 cursor-pointer rounded-lg border-[#4F46E5]/30 bg-[#EEF2FF]/70 px-2 text-[11px] font-semibold text-[#4F46E5]"
                        >
                          {isLoading ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3" />
                          )}
                          AI Polish
                        </Button>
                      ) : (
                        <GuestActionGate>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 cursor-pointer rounded-lg border-[#4F46E5]/30 bg-[#EEF2FF]/70 px-2 text-[11px] font-semibold text-[#4F46E5]"
                          >
                            <Sparkles className="h-3 w-3" />
                            AI Polish
                          </Button>
                        </GuestActionGate>
                      )}
                    </div>

                    {options && options.length > 0 && (
                      <div className="space-y-1 rounded-xl border border-emerald-200 bg-[#ECFDF5]/60 p-2">
                        {options.map((opt) => (
                          <button
                            key={opt.tone}
                            type="button"
                            onClick={() => {
                              const updated = data.projects.map((item) =>
                                item.id === proj.id
                                  ? {
                                      ...item,
                                      bullets: item.bullets.map((b, i) =>
                                        i === bIdx ? opt.text : b
                                      ),
                                    }
                                  : item
                              );
                              onChange({ ...data, projects: updated });
                              setBulletOptionsMap((prev) => {
                                const copy = { ...prev };
                                delete copy[bulletKey];
                                return copy;
                              });
                              toast.success(`Applied ${opt.tone} rewrite`);
                            }}
                            className="block w-full cursor-pointer rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-left text-[11.5px] text-slate-800 hover:border-[#4F46E5]"
                          >
                            <span className="mr-1.5 rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-emerald-800">
                              {opt.tone}
                            </span>
                            {opt.text}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {activeSection === "skills" && (
        <div className="space-y-4 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3 dark:border-zinc-800">
            <h2 className="text-[16px] font-bold text-[#0F172A] dark:text-white">
              Grouped Skills
            </h2>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  onChange({
                    ...data,
                    skills: [
                      ...data.skills,
                      {
                        id: createId("sk"),
                        category: "Additional Tools",
                        items: [],
                      },
                    ],
                  })
                }
                className="h-8.5 cursor-pointer rounded-lg text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Group
              </Button>
              {mode === "cloud" ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSuggestSkills}
                  disabled={skillsLoading}
                  className="h-8.5 cursor-pointer rounded-lg bg-[#4F46E5] px-3 text-xs font-semibold text-white hover:bg-[#4338CA]"
                >
                  {skillsLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Suggest Skills
                </Button>
              ) : (
                <GuestActionGate>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8.5 cursor-pointer rounded-lg bg-[#4F46E5] px-3 text-xs font-semibold text-white hover:bg-[#4338CA]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Suggest Skills
                  </Button>
                </GuestActionGate>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {data.skills.map((group) => (
              <div
                key={group.id}
                className="space-y-2.5 rounded-xl border border-zinc-200/80 bg-[#FAF9F6]/60 p-3.5 dark:border-zinc-700 dark:bg-zinc-900/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <Input
                    value={group.category}
                    onChange={(e) => {
                      const updated = data.skills.map((g) =>
                        g.id === group.id
                          ? { ...g, category: e.target.value }
                          : g
                      );
                      onChange({ ...data, skills: updated });
                    }}
                    className="h-8 max-w-xs rounded-lg bg-white text-xs font-bold dark:bg-zinc-900"
                  />
                  <button
                    type="button"
                    aria-label="Remove skill group"
                    onClick={() =>
                      onChange({
                        ...data,
                        skills: data.skills.filter((g) => g.id !== group.id),
                      })
                    }
                    className="cursor-pointer rounded p-1 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-xs font-medium text-[#0F172A] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      {item}
                      <button
                        type="button"
                        aria-label={`Remove ${item}`}
                        onClick={() => {
                          const updated = data.skills.map((g) =>
                            g.id === group.id
                              ? {
                                  ...g,
                                  items: g.items.filter((s) => s !== item),
                                }
                              : g
                          );
                          onChange({ ...data, skills: updated });
                        }}
                        className="cursor-pointer text-zinc-400 hover:text-red-500"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Input
                    value={newSkillByGroup[group.id] ?? ""}
                    onChange={(e) =>
                      setNewSkillByGroup((prev) => ({
                        ...prev,
                        [group.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const val = (newSkillByGroup[group.id] ?? "").trim();
                        if (!val) return;
                        const updated = data.skills.map((g) =>
                          g.id === group.id && !g.items.includes(val)
                            ? { ...g, items: [...g.items, val] }
                            : g
                        );
                        onChange({ ...data, skills: updated });
                        setNewSkillByGroup((prev) => ({
                          ...prev,
                          [group.id]: "",
                        }));
                      }
                    }}
                    placeholder="Type skill & press Enter..."
                    className="h-8 rounded-lg bg-white text-xs dark:bg-zinc-900"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const val = (newSkillByGroup[group.id] ?? "").trim();
                      if (!val) return;
                      const updated = data.skills.map((g) =>
                        g.id === group.id && !g.items.includes(val)
                          ? { ...g, items: [...g.items, val] }
                          : g
                      );
                      onChange({ ...data, skills: updated });
                      setNewSkillByGroup((prev) => ({
                        ...prev,
                        [group.id]: "",
                      }));
                    }}
                    className="h-8 cursor-pointer rounded-lg text-xs"
                  >
                    Add
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {suggestedGroups.length > 0 && (
            <div className="space-y-2 rounded-xl border border-indigo-200 bg-[#EEF2FF]/60 p-3.5 dark:border-indigo-900 dark:bg-indigo-950/30">
              <p className="text-xs font-bold text-[#4338CA] dark:text-indigo-300">
                AI Suggested Missing Skills (click to add):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {suggestedGroups.flatMap((grp) =>
                  grp.items.map((item) => (
                    <button
                      key={`${grp.category}-${item}`}
                      type="button"
                      onClick={() => {
                        const targetGroup = data.skills[0];
                        if (!targetGroup) {
                          onChange({
                            ...data,
                            skills: [
                              {
                                id: createId("sk"),
                                category: grp.category,
                                items: [item],
                              },
                            ],
                          });
                        } else if (!targetGroup.items.includes(item)) {
                          const updated = data.skills.map((g, idx) =>
                            idx === 0 ? { ...g, items: [...g.items, item] } : g
                          );
                          onChange({ ...data, skills: updated });
                        }
                        toast.success(`Added "${item}"`);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#4F46E5] hover:bg-indigo-50"
                    >
                      {item}
                      <Plus className="h-3 w-3" />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeSection === "education" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#0F172A] dark:text-white">
              Education ({data.education.length})
            </h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                onChange({
                  ...data,
                  education: [
                    ...data.education,
                    {
                      id: createId("edu"),
                      institution: "University Name",
                      degree: "B.Tech in Computer Science",
                      field: "Software Engineering",
                      startDate: "2020",
                      endDate: "2024",
                      gpa: "",
                    },
                  ],
                })
              }
              className="h-8.5 cursor-pointer rounded-lg text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Education
            </Button>
          </div>

          {data.education.map((edu) => (
            <div
              key={edu.id}
              className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-4.5 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.08)] dark:border-zinc-800 dark:bg-card"
            >
              <div className="flex justify-between">
                <span className="text-xs font-bold text-[#0F172A] dark:text-white">
                  {edu.institution}
                </span>
                <button
                  type="button"
                  aria-label="Remove education"
                  onClick={() =>
                    onChange({
                      ...data,
                      education: data.education.filter((e) => e.id !== edu.id),
                    })
                  }
                  className="cursor-pointer rounded p-1 text-zinc-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  value={edu.institution}
                  placeholder="Institution"
                  onChange={(e) =>
                    onChange({
                      ...data,
                      education: data.education.map((item) =>
                        item.id === edu.id
                          ? { ...item, institution: e.target.value }
                          : item
                      ),
                    })
                  }
                  className="h-9 rounded-lg text-xs"
                />
                <Input
                  value={edu.degree}
                  placeholder="Degree"
                  onChange={(e) =>
                    onChange({
                      ...data,
                      education: data.education.map((item) =>
                        item.id === edu.id
                          ? { ...item, degree: e.target.value }
                          : item
                      ),
                    })
                  }
                  className="h-9 rounded-lg text-xs"
                />
                <Input
                  value={edu.field}
                  placeholder="Field of Study"
                  onChange={(e) =>
                    onChange({
                      ...data,
                      education: data.education.map((item) =>
                        item.id === edu.id
                          ? { ...item, field: e.target.value }
                          : item
                      ),
                    })
                  }
                  className="h-9 rounded-lg text-xs"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <Input
                    value={edu.startDate}
                    placeholder="Start"
                    onChange={(e) =>
                      onChange({
                        ...data,
                        education: data.education.map((item) =>
                          item.id === edu.id
                            ? { ...item, startDate: e.target.value }
                            : item
                        ),
                      })
                    }
                    className="h-9 rounded-lg text-xs"
                  />
                  <Input
                    value={edu.endDate}
                    placeholder="End"
                    onChange={(e) =>
                      onChange({
                        ...data,
                        education: data.education.map((item) =>
                          item.id === edu.id
                            ? { ...item, endDate: e.target.value }
                            : item
                        ),
                      })
                    }
                    className="h-9 rounded-lg text-xs"
                  />
                  <Input
                    value={edu.gpa ?? ""}
                    placeholder="GPA"
                    onChange={(e) =>
                      onChange({
                        ...data,
                        education: data.education.map((item) =>
                          item.id === edu.id
                            ? { ...item, gpa: e.target.value }
                            : item
                        ),
                      })
                    }
                    className="h-9 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

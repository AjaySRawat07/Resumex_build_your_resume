"use client";

import { useState } from "react";
import { Plus, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { suggestSkillsAction, type SuggestedSkillGroup } from "@/actions/ai";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import {
  createId,
  type SectionFormBaseProps,
} from "@/components/editor/sections/helpers";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function SkillsForm({
  mode,
  data,
  targetRole,
  jobDescription,
  onChange,
}: SectionFormBaseProps) {
  const [loading, setLoading] = useState(false);
  const [suggestedGroups, setSuggestedGroups] = useState<SuggestedSkillGroup[]>(
    []
  );
  const [draftSkillByGroup, setDraftSkillByGroup] = useState<
    Record<string, string>
  >({});

  const handleSuggest = async () => {
    setLoading(true);
    const res = await suggestSkillsAction({
      resumeData: data,
      targetRole: targetRole || data.personalInfo.role || "Software Engineer",
      jobDescription: jobDescription || undefined,
    });
    setLoading(false);

    if (!res.ok) {
      toast.error("Skill suggestions failed", { description: res.error });
      return;
    }

    setSuggestedGroups(res.groups);
    toast.success("Skill suggestions ready");
  };

  const addSkillToGroup = (groupId: string) => {
    const val = (draftSkillByGroup[groupId] ?? "").trim();
    if (!val) return;
    onChange({
      ...data,
      skills: data.skills.map((g) =>
        g.id === groupId && !g.items.includes(val)
          ? { ...g, items: [...g.items, val] }
          : g
      ),
    });
    setDraftSkillByGroup((prev) => ({ ...prev, [groupId]: "" }));
  };

  return (
    <Card elevation="1">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
        <CardTitle>Skills &amp; tools</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onChange({
                ...data,
                skills: [
                  ...data.skills,
                  { id: createId("sk"), category: "New category", items: [] },
                ],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add group
          </Button>

          {mode === "cloud" ? (
            <Button
              variant="accent"
              size="sm"
              loading={loading}
              onClick={handleSuggest}
            >
              {!loading && (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Suggest skills
            </Button>
          ) : (
            <GuestActionGate>
              <Button variant="accent" size="sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Suggest skills
              </Button>
            </GuestActionGate>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {data.skills.map((group) => (
          <div
            key={group.id}
            className="space-y-3 rounded-md border border-hairline bg-canvas p-3.5"
          >
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="Category name"
                  value={group.category}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      skills: data.skills.map((g) =>
                        g.id === group.id
                          ? { ...g, category: e.target.value }
                          : g
                      ),
                    })
                  }
                />
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${group.category} group`}
                onClick={() =>
                  onChange({
                    ...data,
                    skills: data.skills.filter((g) => g.id !== group.id),
                  })
                }
                className="text-ink-muted hover:bg-danger-tint hover:text-danger"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {group.items.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex max-w-full items-center rounded-xl border border-hairline bg-surface pl-3 text-sm font-medium wrap-anywhere text-ink"
                >
                  {skill}
                  <button
                    type="button"
                    aria-label={`Remove ${skill}`}
                    onClick={() =>
                      onChange({
                        ...data,
                        skills: data.skills.map((g) =>
                          g.id === group.id
                            ? {
                                ...g,
                                items: g.items.filter((i) => i !== skill),
                              }
                            : g
                        ),
                      })
                    }
                    className="grid size-11 shrink-0 place-items-center rounded-xl text-ink-muted hover:bg-danger-tint hover:text-danger"
                  >
                    <X size={16} aria-hidden />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label={`Add skill to ${group.category}`}
                  value={draftSkillByGroup[group.id] ?? ""}
                  placeholder="Type a skill and press Enter"
                  onChange={(e) =>
                    setDraftSkillByGroup((prev) => ({
                      ...prev,
                      [group.id]: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkillToGroup(group.id);
                    }
                  }}
                />
              </div>
              <Button
                variant="outline"
                size="default"
                onClick={() => addSkillToGroup(group.id)}
              >
                Add
              </Button>
            </div>
          </div>
        ))}

        {suggestedGroups.length > 0 && (
          <div className="space-y-2.5 rounded-md border border-accent-ink/20 bg-accent-tint p-3.5">
            <p className="text-xs font-semibold text-accent-ink">
              Select skills you use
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
                        onChange({
                          ...data,
                          skills: data.skills.map((g, idx) =>
                            idx === 0 ? { ...g, items: [...g.items, item] } : g
                          ),
                        });
                      }
                      toast.success(`Added "${item}"`);
                    }}
                    className="inline-flex min-h-11 max-w-full cursor-pointer items-center gap-1 wrap-anywhere rounded-[var(--radius-xs)] border border-accent-ink/25 bg-surface px-2.5 py-1 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-tint"
                  >
                    {item}
                    <Plus className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { enhanceBulletAction, type BulletRewriteOption } from "@/actions/ai";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import { QuantifyItDialog } from "@/components/editor/QuantifyItDialog";
import {
  DragHandleButton,
  SortableItemWrapper,
  SortableListContainer,
} from "@/components/editor/SortablePrimitives";
import {
  createId,
  moveItem,
  type SectionFormBaseProps,
} from "@/components/editor/sections/helpers";
import { reorderByIds, reorderByIndex } from "@/lib/reorder";
import { EmptyState } from "@/components/shared/EmptyState";
import { WordDiffView } from "@/components/shared/WordDiffView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function ExperienceForm({
  mode,
  data,
  targetRole,
  jobDescription,
  onChange,
}: SectionFormBaseProps) {
  const [polishingKey, setPolishingKey] = useState<string | null>(null);
  const [optionsMap, setOptionsMap] = useState<
    Record<string, BulletRewriteOption[]>
  >({});
  const [undoMap, setUndoMap] = useState<Record<string, string>>({});
  const [quantifyTarget, setQuantifyTarget] = useState<{
    expId: string;
    bIdx: number;
    bullet: string;
    role: string;
  } | null>(null);

  const handlePolish = async (bulletKey: string, text: string) => {
    if (!text.trim()) {
      toast.error("Add a bullet draft first before running AI polish.");
      return;
    }

    setPolishingKey(bulletKey);
    const res = await enhanceBulletAction({
      bullet: text,
      role: targetRole || data.personalInfo.role || "Software Engineer",
      jobDescription: jobDescription || undefined,
    });
    setPolishingKey(null);

    if (!res.ok) {
      toast.error("AI polish failed", { description: res.error });
      return;
    }

    setOptionsMap((prev) => ({ ...prev, [bulletKey]: res.rewrites }));
  };

  const handleAddRole = () => {
    onChange({
      ...data,
      experience: [
        ...data.experience,
        {
          id: createId("exp"),
          company: "Company name",
          role: "Role title",
          location: "Remote",
          startDate: "2024",
          endDate: "Present",
          bullets: [
            "Describe one measurable impact using concrete tools and outcomes.",
          ],
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          Experience ({data.experience.length})
        </h2>
        <Button variant="outline" size="sm" onClick={handleAddRole}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add role
        </Button>
      </div>

      {data.experience.length === 0 ? (
        <EmptyState
          title="No work experience added yet"
          description="Add internships, full-time roles, or freelance engagements to showcase measurable impact."
          action={
            <Button variant="default" size="sm" onClick={handleAddRole}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add first role
            </Button>
          }
        />
      ) : (
        <SortableListContainer
          ids={data.experience.map((e) => e.id)}
          ariaLabel="Work experience roles"
          onReorder={(activeId, overId) =>
            onChange({
              ...data,
              experience: reorderByIds(
                data.experience,
                (item) => item.id,
                activeId,
                overId
              ),
            })
          }
        >
          <div className="space-y-4">
            {data.experience.map((exp, idx) => (
              <SortableItemWrapper key={exp.id} id={exp.id}>
                {({ attributes, listeners }) => (
                  <Card elevation="1">
                    <CardContent className="space-y-4 pt-4">
                      <div className="flex items-center justify-between border-b border-hairline pb-2.5">
                        <div className="flex items-center gap-1.5">
                          <DragHandleButton
                            attributes={attributes}
                            listeners={listeners}
                            label={`Drag to reorder role ${idx + 1}`}
                          />
                          <span className="font-mono text-xs font-medium text-ink-muted">
                            Role #{idx + 1}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Move role ${idx + 1} up`}
                    disabled={idx === 0}
                    onClick={() =>
                      onChange({
                        ...data,
                        experience: moveItem(data.experience, idx, -1),
                      })
                    }
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Move role ${idx + 1} down`}
                    disabled={idx === data.experience.length - 1}
                    onClick={() =>
                      onChange({
                        ...data,
                        experience: moveItem(data.experience, idx, 1),
                      })
                    }
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Remove role ${idx + 1}`}
                    onClick={() =>
                      onChange({
                        ...data,
                        experience: data.experience.filter(
                          (item) => item.id !== exp.id
                        ),
                      })
                    }
                    className="text-ink-muted hover:bg-danger-tint hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Company"
                  value={exp.company}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      experience: data.experience.map((item) =>
                        item.id === exp.id
                          ? { ...item, company: e.target.value }
                          : item
                      ),
                    })
                  }
                />
                <Input
                  label="Role title"
                  value={exp.role}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      experience: data.experience.map((item) =>
                        item.id === exp.id
                          ? { ...item, role: e.target.value }
                          : item
                      ),
                    })
                  }
                />
                <Input
                  label="Location"
                  value={exp.location}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      experience: data.experience.map((item) =>
                        item.id === exp.id
                          ? { ...item, location: e.target.value }
                          : item
                      ),
                    })
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Start"
                    value={exp.startDate}
                    onChange={(e) =>
                      onChange({
                        ...data,
                        experience: data.experience.map((item) =>
                          item.id === exp.id
                            ? { ...item, startDate: e.target.value }
                            : item
                        ),
                      })
                    }
                  />
                  <Input
                    label="End"
                    value={exp.endDate}
                    onChange={(e) =>
                      onChange({
                        ...data,
                        experience: data.experience.map((item) =>
                          item.id === exp.id
                            ? { ...item, endDate: e.target.value }
                            : item
                        ),
                      })
                    }
                  />
                </div>
              </div>

              {/* Impact Bullets */}
              <div className="space-y-3 border-t border-hairline pt-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">
                    Impact bullets
                  </span>
                  <Button
                    variant="link"
                    size="xs"
                    onClick={() =>
                      onChange({
                        ...data,
                        experience: data.experience.map((item) =>
                          item.id === exp.id
                            ? { ...item, bullets: [...item.bullets, ""] }
                            : item
                        ),
                      })
                    }
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add bullet
                  </Button>
                </div>

                <SortableListContainer
                  ids={exp.bullets.map((_, bIdx) => `${exp.id}-bullet-${bIdx}`)}
                  ariaLabel={`Bullets for ${exp.role || `Role ${idx + 1}`}`}
                  onReorder={(activeId, overId) => {
                    const fromIdx = Number(activeId.split("-bullet-").pop());
                    const toIdx = Number(overId.split("-bullet-").pop());
                    if (Number.isNaN(fromIdx) || Number.isNaN(toIdx)) return;
                    onChange({
                      ...data,
                      experience: data.experience.map((item) =>
                        item.id === exp.id
                          ? {
                              ...item,
                              bullets: reorderByIndex(
                                item.bullets,
                                fromIdx,
                                toIdx
                              ),
                            }
                          : item
                      ),
                    });
                  }}
                >
                  <div className="space-y-3">
                    {exp.bullets.map((bullet, bIdx) => {
                      const bulletKey = `${exp.id}-${bIdx}`;
                      const bulletSortId = `${exp.id}-bullet-${bIdx}`;
                      const options = optionsMap[bulletKey];
                      const isLoading = polishingKey === bulletKey;

                      return (
                        <SortableItemWrapper
                          key={bulletSortId}
                          id={bulletSortId}
                        >
                          {({
                            attributes: bulletAttrs,
                            listeners: bulletListeners,
                          }) => (
                            <div className="space-y-2">
                              <div className="flex items-start gap-1.5 sm:gap-2">
                                <div className="flex flex-col items-center gap-0.5 pt-6">
                                  <DragHandleButton
                                    attributes={bulletAttrs}
                                    listeners={bulletListeners}
                                    label={`Drag to reorder bullet ${bIdx + 1}`}
                                  />
                                  <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label={`Move bullet ${bIdx + 1} up`}
                                    disabled={bIdx === 0}
                                    onClick={() =>
                                      onChange({
                                        ...data,
                                        experience: data.experience.map((item) =>
                                          item.id === exp.id
                                            ? {
                                                ...item,
                                                bullets: reorderByIndex(
                                                  item.bullets,
                                                  bIdx,
                                                  bIdx - 1
                                                ),
                                              }
                                            : item
                                        ),
                                      })
                                    }
                                  >
                                    <ArrowUp className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    aria-label={`Move bullet ${bIdx + 1} down`}
                                    disabled={bIdx === exp.bullets.length - 1}
                                    onClick={() =>
                                      onChange({
                                        ...data,
                                        experience: data.experience.map((item) =>
                                          item.id === exp.id
                                            ? {
                                                ...item,
                                                bullets: reorderByIndex(
                                                  item.bullets,
                                                  bIdx,
                                                  bIdx + 1
                                                ),
                                              }
                                            : item
                                        ),
                                      })
                                    }
                                  >
                                    <ArrowDown className="h-3 w-3" />
                                  </Button>
                                </div>

                                <div className="min-w-0 flex-1">
                                  <Textarea
                                    label={`Bullet ${bIdx + 1}`}
                                    rows={2}
                                    value={bullet}
                                    onChange={(e) =>
                                      onChange({
                                        ...data,
                                        experience: data.experience.map((item) =>
                                          item.id === exp.id
                                            ? {
                                                ...item,
                                                bullets: item.bullets.map(
                                                  (b, i) =>
                                                    i === bIdx
                                                      ? e.target.value
                                                      : b
                                                ),
                                              }
                                            : item
                                        ),
                                      })
                                    }
                                    className="min-h-16"
                                  />
                                </div>

                        <div className="flex flex-col gap-1.5 pt-6">
                          {mode === "cloud" ? (
                            <>
                              <Button
                                variant="outline"
                                size="xs"
                                loading={isLoading}
                                onClick={() => handlePolish(bulletKey, bullet)}
                                className="border-accent-ink/30 bg-accent-tint text-accent-ink hover:bg-accent-tint/80"
                              >
                                {!isLoading && (
                                  <Sparkles
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                )}
                                Polish
                              </Button>
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() =>
                                  setQuantifyTarget({
                                    expId: exp.id,
                                    bIdx,
                                    bullet,
                                    role:
                                      exp.role ||
                                      targetRole ||
                                      data.personalInfo.role ||
                                      "Software Engineer",
                                  })
                                }
                              >
                                <Target
                                  className="h-3 w-3 text-accent-ink"
                                  aria-hidden="true"
                                />
                                Quantify
                              </Button>
                            </>
                          ) : (
                            <>
                              <GuestActionGate>
                                <Button
                                  variant="outline"
                                  size="xs"
                                  className="border-accent-ink/30 bg-accent-tint text-accent-ink"
                                >
                                  <Sparkles
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  Polish
                                </Button>
                              </GuestActionGate>
                              <GuestActionGate>
                                <Button variant="outline" size="xs">
                                  <Target
                                    className="h-3 w-3 text-accent-ink"
                                    aria-hidden="true"
                                  />
                                  Quantify
                                </Button>
                              </GuestActionGate>
                            </>
                          )}

                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Delete bullet ${bIdx + 1}`}
                            onClick={() =>
                              onChange({
                                ...data,
                                experience: data.experience.map((item) =>
                                  item.id === exp.id
                                    ? {
                                        ...item,
                                        bullets: item.bullets.filter(
                                          (_, i) => i !== bIdx
                                        ),
                                      }
                                    : item
                                ),
                              })
                            }
                            className="self-end text-ink-muted hover:bg-danger-tint hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {undoMap[bulletKey] && (
                        <div className="flex items-center justify-end">
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              const prevText = undoMap[bulletKey];
                              onChange({
                                ...data,
                                experience: data.experience.map((item) =>
                                  item.id === exp.id
                                    ? {
                                        ...item,
                                        bullets: item.bullets.map((b, i) =>
                                          i === bIdx ? prevText : b
                                        ),
                                      }
                                    : item
                                ),
                              });
                              setUndoMap((prev) => {
                                const copy = { ...prev };
                                delete copy[bulletKey];
                                return copy;
                              });
                              toast.info("Restored previous bullet");
                            }}
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            Undo rewrite
                          </Button>
                        </div>
                      )}

                      {options && options.length > 0 && (
                        <div className="space-y-2.5 rounded-md border border-signal/25 bg-canvas p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-signal">
                              Review word-level diff &amp; choose a rewrite
                            </p>
                            <Button
                              variant="ghost"
                              size="xs"
                              onClick={() =>
                                setOptionsMap((prev) => {
                                  const copy = { ...prev };
                                  delete copy[bulletKey];
                                  return copy;
                                })
                              }
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                              Reject all
                            </Button>
                          </div>
                          {options.map((opt) => (
                            <div
                              key={opt.tone}
                              className="space-y-2 rounded-sm border border-hairline bg-surface p-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <Badge variant="pass" className="capitalize">
                                  {opt.tone}
                                </Badge>
                                <Button
                                  variant="default"
                                  size="xs"
                                  onClick={() => {
                                    setUndoMap((prev) => ({
                                      ...prev,
                                      [bulletKey]: bullet,
                                    }));
                                    onChange({
                                      ...data,
                                      experience: data.experience.map((item) =>
                                        item.id === exp.id
                                          ? {
                                              ...item,
                                              bullets: item.bullets.map(
                                                (b, i) =>
                                                  i === bIdx ? opt.text : b
                                              ),
                                            }
                                          : item
                                      ),
                                    });
                                    setOptionsMap((prev) => {
                                      const copy = { ...prev };
                                      delete copy[bulletKey];
                                      return copy;
                                    });
                                    toast.success(`Applied ${opt.tone} rewrite`);
                                  }}
                                >
                                  <Check
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  Accept
                                </Button>
                              </div>
                              <WordDiffView before={bullet} after={opt.text} />
                            </div>
                          ))}
                        </div>
                      )}
                            </div>
                          )}
                        </SortableItemWrapper>
                      );
                    })}
                  </div>
                </SortableListContainer>
              </div>
            </CardContent>
          </Card>
                )}
              </SortableItemWrapper>
            ))}
          </div>
        </SortableListContainer>
      )}

      <QuantifyItDialog
        open={Boolean(quantifyTarget)}
        onOpenChange={(open) => {
          if (!open) setQuantifyTarget(null);
        }}
        originalBullet={quantifyTarget?.bullet ?? ""}
        role={
          quantifyTarget?.role ||
          targetRole ||
          data.personalInfo.role ||
          "Software Engineer"
        }
        jobDescription={jobDescription}
        onApplyBullet={(newBullet) => {
          if (!quantifyTarget) return;
          const bKey = `${quantifyTarget.expId}-${quantifyTarget.bIdx}`;
          setUndoMap((prev) => ({
            ...prev,
            [bKey]: quantifyTarget.bullet,
          }));
          onChange({
            ...data,
            experience: data.experience.map((item) =>
              item.id === quantifyTarget.expId
                ? {
                    ...item,
                    bullets: item.bullets.map((b, i) =>
                      i === quantifyTarget.bIdx ? newBullet : b
                    ),
                  }
                : item
            ),
          });
        }}
      />
    </div>
  );
}

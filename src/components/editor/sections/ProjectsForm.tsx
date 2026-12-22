"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { enhanceBulletAction, type BulletRewriteOption } from "@/actions/ai";
import { BulletField } from "./BulletField";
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

export function ProjectsForm({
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
    projId: string;
    bIdx: number;
    bullet: string;
    projectName: string;
  } | null>(null);

  const handlePolish = async (bulletKey: string, text: string) => {
    if (!text.trim()) {
      toast.error("Write a project bullet first before polishing.");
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

  const handleAddProject = () => {
    onChange({
      ...data,
      projects: [
        ...data.projects,
        {
          id: createId("proj"),
          name: "Project name",
          techStack: "TypeScript, Next.js, PostgreSQL",
          link: "github.com/username/project",
          bullets: [
            "Describe the architecture, scale, or workflow problem this project solved.",
          ],
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          Projects ({data.projects.length})
        </h2>
        <Button variant="outline" size="sm" onClick={handleAddProject}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add project
        </Button>
      </div>

      {data.projects.length === 0 ? (
        <EmptyState
          title="No projects listed yet"
          description="Highlight 1–3 personal or production projects with real tech stacks and measurable outcomes."
          action={
            <Button variant="default" size="sm" onClick={handleAddProject}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add first project
            </Button>
          }
        />
      ) : (
        <SortableListContainer
          ids={data.projects.map((p) => p.id)}
          ariaLabel="Projects"
          onReorder={(activeId, overId) =>
            onChange({
              ...data,
              projects: reorderByIds(
                data.projects,
                (p) => p.id,
                activeId,
                overId
              ),
            })
          }
        >
          <div className="space-y-4">
            {data.projects.map((proj, pIdx) => (
              <SortableItemWrapper key={proj.id} id={proj.id}>
                {({ attributes, listeners }) => (
                  <Card elevation="1">
                    <CardContent className="space-y-4 pt-4">
                      <div className="flex flex-wrap items-center justify-between border-b border-hairline pb-2.5">
                        <div className="flex items-center gap-1.5">
                          <DragHandleButton
                            attributes={attributes}
                            listeners={listeners}
                            label={`Drag to reorder project ${pIdx + 1}`}
                          />
                          <span className="font-mono text-xs font-medium text-ink-muted">
                            Project #{pIdx + 1}
                          </span>
                        </div>
                        <div className="ml-auto flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Move project ${pIdx + 1} up`}
                    disabled={pIdx === 0}
                    onClick={() =>
                      onChange({
                        ...data,
                        projects: moveItem(data.projects, pIdx, -1),
                      })
                    }
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Move project ${pIdx + 1} down`}
                    disabled={pIdx === data.projects.length - 1}
                    onClick={() =>
                      onChange({
                        ...data,
                        projects: moveItem(data.projects, pIdx, 1),
                      })
                    }
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Remove project ${pIdx + 1}`}
                    onClick={() =>
                      onChange({
                        ...data,
                        projects: data.projects.filter((p) => p.id !== proj.id),
                      })
                    }
                    className="text-ink-muted hover:bg-danger-tint hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 @lg:grid-cols-2">
                <Input
                  label="Project name"
                  value={proj.name}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      projects: data.projects.map((p) =>
                        p.id === proj.id ? { ...p, name: e.target.value } : p
                      ),
                    })
                  }
                />
                <Input
                  label="Tech stack"
                  value={proj.techStack}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      projects: data.projects.map((p) =>
                        p.id === proj.id
                          ? { ...p, techStack: e.target.value }
                          : p
                      ),
                    })
                  }
                />
              </div>

              <Input
                label="Live link or repository"
                value={proj.link}
                onChange={(e) =>
                  onChange({
                    ...data,
                    projects: data.projects.map((p) =>
                      p.id === proj.id ? { ...p, link: e.target.value } : p
                    ),
                  })
                }
              />

              <div className="space-y-3 border-t border-hairline pt-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">
                    Highlights
                  </span>
                  <Button
                    variant="link"
                    size="xs"
                    onClick={() =>
                      onChange({
                        ...data,
                        projects: data.projects.map((p) =>
                          p.id === proj.id
                            ? { ...p, bullets: [...p.bullets, ""] }
                            : p
                        ),
                      })
                    }
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add highlight
                  </Button>
                </div>

                <SortableListContainer
                  ids={proj.bullets.map(
                    (_, bIdx) => `${proj.id}-bullet-${bIdx}`
                  )}
                  ariaLabel={`Highlights for ${proj.name || `Project ${pIdx + 1}`}`}
                  onReorder={(activeId, overId) => {
                    const fromIdx = Number(activeId.split("-bullet-").pop());
                    const toIdx = Number(overId.split("-bullet-").pop());
                    if (Number.isNaN(fromIdx) || Number.isNaN(toIdx)) return;
                    onChange({
                      ...data,
                      projects: data.projects.map((item) =>
                        item.id === proj.id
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
                    {proj.bullets.map((bullet, bIdx) => {
                      const bulletKey = `${proj.id}-${bIdx}`;
                      const bulletSortId = `${proj.id}-bullet-${bIdx}`;
                      const options = optionsMap[bulletKey];
                      const isLoading = polishingKey === bulletKey;

                      return (
                        <SortableItemWrapper
                          key={bulletSortId}
                          id={bulletSortId}
                        >
                          {(handle) => (
                            <div className="space-y-2">
                              <BulletField
                                kind="Highlight"
                                mode={mode}
                                handle={handle}
                                bullets={proj.bullets}
                                index={bIdx}
                                polishing={isLoading}
                                onChange={(bullets) =>
                                  onChange({
                                    ...data,
                                    projects: data.projects.map((item) =>
                                      item.id === proj.id ? { ...item, bullets } : item
                                    ),
                                  })
                                }
                                onPolish={() => handlePolish(bulletKey, bullet)}
                                onQuantify={() =>
                                  setQuantifyTarget({
                                    projId: proj.id,
                                    bIdx,
                                    bullet,
                                    projectName: proj.name,
                                  })
                                }
                              />

                      {undoMap[bulletKey] && (
                        <div className="flex items-center justify-end">
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              const prevText = undoMap[bulletKey];
                              onChange({
                                ...data,
                                projects: data.projects.map((item) =>
                                  item.id === proj.id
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
                              toast.info("Restored previous project highlight");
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
                                      projects: data.projects.map((item) =>
                                        item.id === proj.id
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
          quantifyTarget?.projectName ||
          targetRole ||
          data.personalInfo.role ||
          "Software Engineer"
        }
        jobDescription={jobDescription}
        onApplyBullet={(newBullet) => {
          if (!quantifyTarget) return;
          const bKey = `${quantifyTarget.projId}-${quantifyTarget.bIdx}`;
          setUndoMap((prev) => ({
            ...prev,
            [bKey]: quantifyTarget.bullet,
          }));
          onChange({
            ...data,
            projects: data.projects.map((item) =>
              item.id === quantifyTarget.projId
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

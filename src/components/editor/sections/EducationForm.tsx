"use client";

import { Plus, Trash2 } from "lucide-react";
import type { ResumeData } from "@/types/resume";
import { createId } from "@/components/editor/sections/helpers";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/EmptyState";

interface EducationFormProps {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
}

export function EducationForm({ data, onChange }: EducationFormProps) {
  const handleAdd = () => {
    onChange({
      ...data,
      education: [
        ...data.education,
        {
          id: createId("edu"),
          institution: "University name",
          degree: "Degree",
          field: "Field of study",
          startDate: "2020",
          endDate: "2024",
          gpa: "",
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
          Education ({data.education.length})
        </h2>
        <Button variant="outline" size="sm" onClick={handleAdd}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add education
        </Button>
      </div>

      {data.education.length === 0 ? (
        <EmptyState
          title="No education entries yet"
          description="Add your university degrees, certifications, or relevant coursework."
          action={
            <Button variant="default" size="sm" onClick={handleAdd}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add education
            </Button>
          }
        />
      ) : (
        data.education.map((edu) => (
          <Card key={edu.id} elevation="1">
            <CardContent className="space-y-3.5 pt-4">
              <div className="flex items-center justify-between border-b border-hairline pb-2.5">
                <span className="min-w-0 text-sm font-semibold wrap-anywhere text-ink">
                  {edu.institution || "Education entry"}
                </span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Remove ${edu.institution || "education entry"}`}
                  onClick={() =>
                    onChange({
                      ...data,
                      education: data.education.filter((e) => e.id !== edu.id),
                    })
                  }
                  className="text-ink-muted hover:bg-danger-tint hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>

              <div className="grid gap-3 @lg:grid-cols-2">
                <Input
                  label="Institution"
                  value={edu.institution}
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
                />
                <Input
                  label="Degree"
                  value={edu.degree}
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
                />
                <Input
                  label="Field of study"
                  wrapperClassName="@lg:col-span-2"
                  value={edu.field}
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
                />
                <div className="grid grid-cols-3 gap-2 @lg:col-span-2">
                  <Input
                    label="Start"
                    value={edu.startDate}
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
                  />
                  <Input
                    label="End"
                    value={edu.endDate}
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
                  />
                  <Input
                    label="GPA"
                    value={edu.gpa ?? ""}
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
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

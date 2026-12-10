"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { generateSummaryAction } from "@/actions/ai";
import { GuestActionGate } from "@/components/editor/GuestActionGate";
import type { SectionFormBaseProps } from "@/components/editor/sections/helpers";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export function SummaryForm({
  mode,
  data,
  targetRole,
  jobDescription,
  onChange,
}: SectionFormBaseProps) {
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<string[]>([]);

  const handleGenerate = async () => {
    setLoading(true);
    const res = await generateSummaryAction({
      resumeData: data,
      targetRole: targetRole || data.personalInfo.role || "Software Engineer",
      jobDescription: jobDescription || undefined,
    });
    setLoading(false);

    if (!res.ok) {
      toast.error("Could not generate summary", { description: res.error });
      return;
    }

    setOptions(res.summaries);
    toast.success("Generated 2 summary drafts");
  };

  return (
    <Card elevation="1">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3.5">
        <CardTitle>Professional summary</CardTitle>
        {mode === "cloud" ? (
          <Button
            variant="accent"
            size="sm"
            loading={loading}
            onClick={handleGenerate}
          >
            {!loading && <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
            AI generate summary
          </Button>
        ) : (
          <GuestActionGate>
            <Button variant="accent" size="sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              AI generate summary
            </Button>
          </GuestActionGate>
        )}
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <Textarea
          label="Summary copy"
          rows={5}
          value={data.summary}
          onChange={(e) => onChange({ ...data, summary: e.target.value })}
          placeholder="Write 2–3 focused sentences highlighting domain experience, core tools, and measurable outcomes..."
          hint="Keep it concise (40–65 words) so recruiters can scan it in seconds."
        />

        {options.length > 0 && (
          <div className="space-y-2 rounded-md border border-signal/25 bg-signal-tint p-3.5">
            <p className="text-xs font-semibold text-signal">
              Select a generated summary to apply
            </p>
            {options.map((text, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onChange({ ...data, summary: text });
                  setOptions([]);
                  toast.success("Summary updated");
                }}
                className="block w-full cursor-pointer rounded-sm border border-signal/20 bg-surface p-3 text-left text-xs leading-relaxed text-ink transition-colors hover:border-accent-ink"
              >
                {text}
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

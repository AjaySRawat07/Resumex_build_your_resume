"use client";

import { useState } from "react";
import { AiUsageMeter } from "@/components/shared/AiUsageMeter";
import { Textarea } from "@/components/ui/textarea";
import { RewriteActions } from "../RewriteActions";
import type { SectionFormBaseProps } from "./helpers";

export function SummaryForm({
  mode,
  data,
  targetRole,
  jobDescription,
  onChange,
}: SectionFormBaseProps) {
  const [usageRefreshKey, setUsageRefreshKey] = useState(0);
  const words = data.summary.trim().match(/\S+/g)?.length ?? 0;

  return (
    <div className="space-y-4">
      <h2 className="text-2xl lg:text-[28px]">Professional summary</h2>
      <Textarea
        aria-label="Summary copy"
        rows={7}
        value={data.summary}
        onChange={(e) => onChange({ ...data, summary: e.target.value })}
        placeholder="Describe your role, key skills and a result you’re proud of."
        hint={`${words} ${words === 1 ? "word" : "words"} · Aim for 40–65 words`}
      />
      <RewriteActions
        mode={mode}
        request={{
          feature: "summary",
          resumeData: data,
          targetRole: targetRole || data.personalInfo.role || "Software Engineer",
          jobDescription: jobDescription || undefined,
        }}
        onApply={(summary) => onChange({ ...data, summary })}
        onUsage={() => setUsageRefreshKey((key) => key + 1)}
      />
      <AiUsageMeter compact refreshKey={usageRefreshKey} className="border-0 px-0" />
    </div>
  );
}

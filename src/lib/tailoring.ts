import { computeDeterministicAtsScore } from "@/server/ai/ats-scorer";
import type { ResumeData, ResumeDesignConfig } from "@/types/resume";

export type ResumeSnapshot = {
  title: string;
  templateId: string;
  accentColor: string;
  designConfig: ResumeDesignConfig;
  jobDescription: string;
  data: ResumeData;
};

export type TailorEdit = {
  id: string;
  label: string;
  before: string;
  after: string;
  reason: string;
  items?: string[];
};

export function rulesReport(data: ResumeData, jd: string) {
  const {
    score,
    breakdown,
    keywordScore,
    formattingScore,
    impactScore,
    matchedKeywords,
    missingKeywords,
    fixes,
  } = computeDeterministicAtsScore(data, jd);
  return {
    score,
    deterministicScore: score,
    targeted: Boolean(jd.trim()),
    breakdown,
    keywordScore,
    formattingScore,
    impactScore,
    matchedKeywords,
    missingKeywords,
    fixes,
  };
}

export function applyEdits(
  data: ResumeData,
  edits: readonly TailorEdit[]
): ResumeData {
  const revised = structuredClone(data);
  for (const edit of edits) {
    const [field, index, bullet] = edit.id.split(":");
    if (field === "summary") revised.summary = edit.after;
    else if (field === "skills" && edit.items)
      revised.skills[Number(index)].items = edit.items;
    else if (field === "experience" || field === "projects")
      revised[field][Number(index)].bullets[Number(bullet)] = edit.after;
  }
  return revised;
}

export function versionDifferences(
  current: ResumeSnapshot,
  next: ResumeSnapshot
) {
  function sections(s: ResumeSnapshot) {
    const { data: d } = s;
    return {
      "Document title": s.title,
      "Target job": s.jobDescription,
      "Template and layout": [
        s.templateId,
        s.accentColor,
        s.designConfig.fontPairing,
        s.designConfig.fontSize,
        s.designConfig.spacing,
        s.designConfig.margins,
        ...d.sectionOrder,
        ...s.designConfig.hiddenSections.map((k) => "Hidden " + k),
      ].join(" · "),
      Profile: Object.entries(d.personalInfo)
        .filter(([key]) => key !== "avatarUrl")
        .map(([, v]) => v)
        .join(" · "),
      Summary: d.summary,
      Experience: d.experience
        .map((e) =>
          [
            e.company,
            e.role,
            e.location,
            e.startDate,
            e.endDate,
            ...e.bullets,
          ].join(" · ")
        )
        .join("\n"),
      Projects: d.projects
        .map((p) => [p.name, p.techStack, p.link, ...p.bullets].join(" · "))
        .join("\n"),
      Education: d.education
        .map((e) =>
          [
            e.institution,
            e.field,
            e.degree,
            e.startDate,
            e.endDate,
            e.gpa,
          ].join(" · ")
        )
        .join("\n"),
      Skills: d.skills
        .map((g) => [g.category, ...g.items, g.level].join(" · "))
        .join("\n"),
    };
  }
  const left = sections(current),
    right = sections(next);
  const differences = (Object.keys(left) as (keyof typeof left)[])
    .filter((key) => left[key] !== right[key])
    .map((key) => ({
      label: String(key),
      before: left[key],
      after: right[key],
    }));
  if (current.data.personalInfo.avatarUrl !== next.data.personalInfo.avatarUrl)
    differences.push({
      label: "Profile photo",
      before: "Current photo setting",
      after: "Saved photo setting",
    });
  return differences;
}

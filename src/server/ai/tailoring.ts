import { z } from "zod";
import { Type, type Schema } from "@google/genai";
import { checkNoNewFacts, fenceXmlData } from "./prompts";
import type { ResumeData } from "@/types/resume";
import type { TailorEdit } from "@/lib/tailoring";
import { CANONICAL_TERMS, containsAlias } from "./ats-scorer";

export const suggestionsSchema = z.object({
  edits: z
    .array(
      z.object({
        id: z.string().max(50),
        after: z.string().trim().min(8).max(800),
        reason: z.string().trim().min(3).max(200),
      })
    )
    .max(6),
});

export const suggestionsFormat: Schema = {
  type: Type.OBJECT,
  properties: {
    edits: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          after: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ["id", "after", "reason"],
      },
    },
  },
  required: ["edits"],
};

export function targets(data: ResumeData) {
  const rows = [{ id: "summary", label: "Summary", before: data.summary }];
  for (const section of ["experience", "projects"] as const) {
    data[section].forEach((entry, index) =>
      entry.bullets.forEach((before, i) =>
        rows.push({
          id: [section, index, i].join(":"),
          label:
            ("role" in entry ? entry.role : entry.name) +
            " · Bullet " +
            (i + 1),
          before,
        })
      )
    );
  }
  return rows;
}

export function tailorPrompt(data: ResumeData, jd: string) {
  return [
    "Tailor the resume for the job description. Return up to six independent edits, each with its exact id, replacement after and a short reason explaining relevance to the job. Return an empty edits array if no useful change is supported.",
    "Use the summary for a concise overview of demonstrated work. For bullets preserve scope, tools and metrics of that exact bullet. Use a concrete action verb, remove filler and keep the result. Retain numbers exactly, with units. Do not invent experience, employment, skills, credentials or placeholders. Do not copy requirements into the resume.",
    fenceXmlData("job_description", jd),
    fenceXmlData(
      "resume_data",
      JSON.stringify({
        role: data.personalInfo.role,
        skills: data.skills.map((g) => g.items),
        fields: targets(data),
      })
    ),
  ].join("\n");
}

function facts(text: string) {
  return (text.match(/[$€£₹]?\d+(?:[,.]\d+)*(?:%|\+|[kKmM]\b)?/g) ?? []).sort();
}

export function prepareEdits(
  data: ResumeData,
  jd: string,
  proposals: z.infer<typeof suggestionsSchema>["edits"]
): TailorEdit[] {
  const rows = targets(data);
  const changes = new Map<string, TailorEdit>();
  const source = [
    ...rows.map((r) => r.before),
    ...data.skills.flatMap((s) => s.items),
    data.personalInfo.role,
  ].join("\n");
  const supportedFigures = new Set(facts(source));
  for (const edit of proposals) {
    const row = rows.find((r) => r.id === edit.id);
    if (
      !row ||
      changes.has(edit.id) ||
      row.before.trim() === edit.after ||
      /\[add metric\]|https?:\/\/|@/i.test(edit.after)
    )
      continue;
    const figures = facts(edit.after);
    if (
      edit.id === "summary"
        ? figures.some((figure) => !supportedFigures.has(figure))
        : !row.before.trim() ||
          figures.join("|") !== facts(row.before).join("|")
    )
      continue;
    if (
      !checkNoNewFacts({
        sourceText: edit.id === "summary" ? source : row.before,
        rewrittenText: edit.after,
      }).passed
    )
      continue;
    // Check literal tool names, not just skill families. A related tool in
    // another role or in the job description does not support a new claim.
    const evidence = (
      edit.id === "summary" ? source : row.before
    ).toLowerCase();
    const rewritten = edit.after.toLowerCase();
    if (
      CANONICAL_TERMS.some((term) =>
        term.aliases.some(
          (alias) =>
            containsAlias(rewritten, alias) && !containsAlias(evidence, alias)
        )
      )
    )
      continue;
    changes.set(edit.id, { ...row, after: edit.after, reason: edit.reason });
  }
  // Reorder existing skills and tighten common weak openers even if AI is offline.
  const job = jd.toLowerCase();
  const relevant = (skill: string) =>
    new RegExp(
      "(?:^|[^a-z0-9])" +
        skill
          .trim()
          .toLowerCase()
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
        "(?:$|[^a-z0-9])"
    ).test(job);
  data.skills.forEach((group, i) => {
    const items = group.items
      .slice()
      .sort((a, b) => Number(relevant(b)) - Number(relevant(a)));
    if (items.some((s, j) => s !== group.items[j])) {
      const id = "skills:" + i;
      changes.set(id, {
        id,
        label: group.category + " · Skills",
        items,
        before: group.items.join(", "),
        after: items.join(", "),
        reason: "Put skills named in the posting first.",
      });
    }
  });
  const verbs: Record<string, string> = {
    building: "Built",
    developing: "Developed",
    designing: "Designed",
    implementing: "Implemented",
    leading: "Led",
    creating: "Created",
    managing: "Managed",
    automating: "Automated",
    optimizing: "Optimized",
  };
  for (const row of rows) {
    if (changes.has(row.id) || row.id === "summary") continue;
    const after = row.before.replace(
      /^responsible for (\w+)\b/i,
      (full, verb: string) =>
        Object.hasOwn(verbs, verb.toLowerCase())
          ? verbs[verb.toLowerCase()]
          : full
    );
    if (after !== row.before)
      changes.set(row.id, {
        ...row,
        after,
        reason:
          "Start with a direct action verb and retain the original outcome.",
      });
  }
  return [...changes.values()].slice(0, 10);
}

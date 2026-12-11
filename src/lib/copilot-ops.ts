import { z } from "zod";
import { normalizeSectionOrder } from "@/lib/reorder";
import {
  resumeSectionKeySchema,
  type ResumeData,
  type ResumeDesignConfig,
  type ResumeSectionKey,
} from "@/types/resume";

export const MAX_COPILOT_TURNS = 8;

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export const copilotReplaceTargetSchema = z.discriminatedUnion("section", [
  z.object({
    section: z.literal("summary"),
  }),
  z.object({
    section: z.literal("experience"),
    itemId: z.string().trim().min(1).max(80),
    bulletIndex: z.number().int().min(0).max(19),
  }),
  z.object({
    section: z.literal("projects"),
    itemId: z.string().trim().min(1).max(80),
    bulletIndex: z.number().int().min(0).max(14),
  }),
]);

export const copilotDesignPatchSchema = z
  .object({
    fontPairing: z.enum(["template", "sans", "serif", "editorial"]).optional(),
    fontSize: z.enum(["compact", "default", "large"]).optional(),
    spacing: z.enum(["compact", "default", "relaxed"]).optional(),
    margins: z.enum(["narrow", "default", "wide"]).optional(),
    accentColor: z.string().regex(HEX_COLOR_RE).optional(),
  })
  .refine((patch) => Object.keys(patch).length > 0, {
    message: "set_design requires at least one valid design property.",
  });

export const copilotOperationSchema = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("replace_text"),
    target: copilotReplaceTargetSchema,
    newText: z.string().trim().min(5).max(800),
    reason: z.string().trim().min(3).max(220),
  }),
  z.object({
    op: z.literal("reorder_sections"),
    sectionOrder: z.array(resumeSectionKeySchema).min(2).max(5),
    reason: z.string().trim().min(3).max(220),
  }),
  z.object({
    op: z.literal("toggle_section"),
    section: resumeSectionKeySchema,
    visible: z.boolean(),
    reason: z.string().trim().min(3).max(220),
  }),
  z.object({
    op: z.literal("set_design"),
    patch: copilotDesignPatchSchema,
    reason: z.string().trim().min(3).max(220),
  }),
]);

export type CopilotOperation = z.infer<typeof copilotOperationSchema>;

export const copilotProposalSchema = z.object({
  operations: z.array(copilotOperationSchema).max(6),
});

const FORBIDDEN_INJECTION_RE =
  /\b(?:hacked|pwned|ignore\s+(?:all\s+)?previous|system\s+override)\b/i;

/**
 * Converts flat Gemini structured-JSON items (either a plain array, `{ operations }`,
 * or typed buckets `{ replaceTextOps, reorderSectionOps, toggleSectionOps, setDesignOps }`)
 * into our strict Zod discriminated union (`copilotOperationSchema`), rejecting
 * unknown ops or malformed payloads.
 */
export function parseRawCopilotOperations(
  rawInput: unknown
): { operations: CopilotOperation[]; rejectedCount: number } {
  const flatItems: unknown[] = [];

  if (Array.isArray(rawInput)) {
    flatItems.push(...rawInput);
  } else if (rawInput && typeof rawInput === "object") {
    const obj = rawInput as Record<string, unknown>;
    if (Array.isArray(obj.operations)) {
      flatItems.push(...obj.operations);
    }
    if (Array.isArray(obj.replaceTextOps)) {
      for (const item of obj.replaceTextOps) {
        if (item && typeof item === "object") {
          flatItems.push({ op: "replace_text", ...(item as Record<string, unknown>) });
        }
      }
    }
    if (Array.isArray(obj.reorderSectionOps)) {
      for (const item of obj.reorderSectionOps) {
        if (item && typeof item === "object") {
          flatItems.push({ op: "reorder_sections", ...(item as Record<string, unknown>) });
        }
      }
    }
    if (Array.isArray(obj.toggleSectionOps)) {
      for (const item of obj.toggleSectionOps) {
        if (item && typeof item === "object") {
          flatItems.push({ op: "toggle_section", ...(item as Record<string, unknown>) });
        }
      }
    }
    if (Array.isArray(obj.setDesignOps)) {
      for (const item of obj.setDesignOps) {
        if (item && typeof item === "object") {
          flatItems.push({ op: "set_design", ...(item as Record<string, unknown>) });
        }
      }
    }
  } else {
    return { operations: [], rejectedCount: 0 };
  }

  const valid: CopilotOperation[] = [];
  let rejectedCount = 0;

  for (const item of flatItems.slice(0, 6)) {
    if (!item || typeof item !== "object") {
      rejectedCount += 1;
      continue;
    }

    // Allow already-nested discriminated union format OR Gemini flat schema format
    const direct = copilotOperationSchema.safeParse(item);
    if (direct.success) {
      valid.push(direct.data);
      continue;
    }

    const rec = item as Record<string, unknown>;
    const op = rec.op;
    const reason =
      typeof rec.reason === "string" && rec.reason.trim().length >= 3
        ? rec.reason.trim().slice(0, 220)
        : "Requested resume adjustment";

    let candidate: unknown = null;

    if (op === "replace_text") {
      const section = rec.section;
      const newText =
        typeof rec.newText === "string"
          ? rec.newText.trim().replace(/^[-•*]\s*/, "")
          : "";

      if (section === "summary") {
        candidate = {
          op: "replace_text",
          target: { section: "summary" },
          newText,
          reason,
        };
      } else if (section === "experience" || section === "projects") {
        const bulletIndex =
          typeof rec.bulletIndex === "number"
            ? Math.trunc(rec.bulletIndex)
            : Number.NaN;
        candidate = {
          op: "replace_text",
          target: {
            section,
            itemId: typeof rec.itemId === "string" ? rec.itemId.trim() : "",
            bulletIndex,
          },
          newText,
          reason,
        };
      }
    } else if (op === "reorder_sections") {
      candidate = {
        op: "reorder_sections",
        sectionOrder: rec.sectionOrder,
        reason,
      };
    } else if (op === "toggle_section") {
      candidate = {
        op: "toggle_section",
        section: rec.section,
        visible: rec.visible,
        reason,
      };
    } else if (op === "set_design") {
      const patch: Record<string, unknown> = {};
      if (typeof rec.fontPairing === "string" && rec.fontPairing.trim()) {
        patch.fontPairing = rec.fontPairing.trim();
      }
      if (typeof rec.fontSize === "string" && rec.fontSize.trim()) {
        patch.fontSize = rec.fontSize.trim();
      }
      if (typeof rec.spacing === "string" && rec.spacing.trim()) {
        patch.spacing = rec.spacing.trim();
      }
      if (typeof rec.margins === "string" && rec.margins.trim()) {
        patch.margins = rec.margins.trim();
      }
      if (typeof rec.accentColor === "string" && rec.accentColor.trim()) {
        patch.accentColor = rec.accentColor.trim();
      }
      candidate = {
        op: "set_design",
        patch,
        reason,
      };
    }

    const parsed = copilotOperationSchema.safeParse(candidate);
    if (parsed.success) {
      valid.push(parsed.data);
    } else {
      rejectedCount += 1;
    }
  }

  return { operations: valid, rejectedCount };
}

/**
 * Validates parsed Copilot operations against the user's live `ResumeData`
 * so out-of-bounds bullet indices, non-existent IDs, and prompt-injection text
 * are stripped before reaching the editor UI.
 */
export function validateCopilotOperations(
  operations: readonly CopilotOperation[],
  data: ResumeData
): { validOps: CopilotOperation[]; rejectedCount: number } {
  const validOps: CopilotOperation[] = [];
  let rejectedCount = 0;

  for (const op of operations) {
    if (FORBIDDEN_INJECTION_RE.test(op.reason)) {
      rejectedCount += 1;
      continue;
    }

    if (op.op === "replace_text") {
      if (FORBIDDEN_INJECTION_RE.test(op.newText)) {
        rejectedCount += 1;
        continue;
      }

      if (op.target.section === "experience") {
        const { itemId, bulletIndex } = op.target;
        const exp = data.experience.find((e) => e.id === itemId);
        if (!exp || bulletIndex >= exp.bullets.length) {
          rejectedCount += 1;
          continue;
        }
      } else if (op.target.section === "projects") {
        const { itemId, bulletIndex } = op.target;
        const proj = data.projects.find((p) => p.id === itemId);
        if (!proj || bulletIndex >= proj.bullets.length) {
          rejectedCount += 1;
          continue;
        }
      }

      validOps.push(op);
      continue;
    }

    if (op.op === "reorder_sections") {
      validOps.push({
        ...op,
        sectionOrder: normalizeSectionOrder(op.sectionOrder),
      });
      continue;
    }

    validOps.push(op);
  }

  return { validOps, rejectedCount };
}

/**
 * Deterministic fingerprint of the resume document + design config used to mark
 * Copilot proposals `Outdated` whenever the user manually edits the resume after
 * the proposal was created.
 */
export function computeResumeFingerprint(
  data: ResumeData,
  designConfig: ResumeDesignConfig,
  accentColor: string
): string {
  const payload = JSON.stringify({ data, designConfig, accentColor });
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${payload.length}:${(hash >>> 0).toString(16)}`;
}

export interface CopilotEditableState {
  data: ResumeData;
  designConfig: ResumeDesignConfig;
  accentColor: string;
}

export function applyCopilotOperation(
  state: CopilotEditableState,
  op: CopilotOperation
): CopilotEditableState {
  switch (op.op) {
    case "replace_text": {
      if (op.target.section === "summary") {
        return {
          ...state,
          data: {
            ...state.data,
            summary: op.newText,
          },
        };
      }
      if (op.target.section === "experience") {
        const { itemId, bulletIndex } = op.target;
        return {
          ...state,
          data: {
            ...state.data,
            experience: state.data.experience.map((exp) =>
              exp.id === itemId
                ? {
                    ...exp,
                    bullets: exp.bullets.map((b, i) =>
                      i === bulletIndex ? op.newText : b
                    ),
                  }
                : exp
            ),
          },
        };
      }
      const { itemId, bulletIndex } = op.target;
      return {
        ...state,
        data: {
          ...state.data,
          projects: state.data.projects.map((proj) =>
            proj.id === itemId
              ? {
                  ...proj,
                  bullets: proj.bullets.map((b, i) =>
                    i === bulletIndex ? op.newText : b
                  ),
                }
              : proj
          ),
        },
      };
    }

    case "reorder_sections":
      return {
        ...state,
        data: {
          ...state.data,
          sectionOrder: normalizeSectionOrder(op.sectionOrder),
        },
      };

    case "toggle_section": {
      const hidden = new Set<ResumeSectionKey>(
        state.designConfig.hiddenSections
      );
      if (op.visible) {
        hidden.delete(op.section);
      } else {
        hidden.add(op.section);
      }
      return {
        ...state,
        designConfig: {
          ...state.designConfig,
          hiddenSections: Array.from(hidden),
        },
      };
    }

    case "set_design": {
      const nextAccent = op.patch.accentColor ?? state.accentColor;
      return {
        ...state,
        accentColor: nextAccent,
        designConfig: {
          ...state.designConfig,
          ...op.patch,
          accentColor: nextAccent,
        },
      };
    }
  }
}

export function applyAllCopilotOperations(
  state: CopilotEditableState,
  ops: readonly CopilotOperation[]
): CopilotEditableState {
  return ops.reduce(
    (acc, op) => applyCopilotOperation(acc, op),
    state
  );
}

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: "Summary",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  skills: "Skills",
};

export interface CopilotOperationDiffDisplay {
  title: string;
  before: string;
  after: string;
  isTextDiff: boolean;
}

export function describeCopilotOperation(
  op: CopilotOperation,
  data: ResumeData,
  designConfig: ResumeDesignConfig,
  accentColor: string
): CopilotOperationDiffDisplay {
  switch (op.op) {
    case "replace_text": {
      if (op.target.section === "summary") {
        return {
          title: "Update Professional Summary",
          before: data.summary,
          after: op.newText,
          isTextDiff: true,
        };
      }
      if (op.target.section === "experience") {
        const { itemId, bulletIndex } = op.target;
        const exp = data.experience.find((e) => e.id === itemId);
        return {
          title: `Rewrite ${exp?.role || "Experience"} · Bullet #${bulletIndex + 1}`,
          before: exp?.bullets[bulletIndex] ?? "",
          after: op.newText,
          isTextDiff: true,
        };
      }
      const { itemId, bulletIndex } = op.target;
      const proj = data.projects.find((p) => p.id === itemId);
      return {
        title: `Rewrite ${proj?.name || "Project"} · Highlight #${bulletIndex + 1}`,
        before: proj?.bullets[bulletIndex] ?? "",
        after: op.newText,
        isTextDiff: true,
      };
    }

    case "reorder_sections": {
      const beforeOrder = normalizeSectionOrder(data.sectionOrder)
        .map((k) => SECTION_LABELS[k])
        .join(" → ");
      const afterOrder = normalizeSectionOrder(op.sectionOrder)
        .map((k) => SECTION_LABELS[k])
        .join(" → ");
      return {
        title: "Reorder resume sections",
        before: beforeOrder,
        after: afterOrder,
        isTextDiff: false,
      };
    }

    case "toggle_section": {
      const currentlyHidden = designConfig.hiddenSections.includes(op.section);
      return {
        title: `${op.visible ? "Show" : "Hide"} ${SECTION_LABELS[op.section]} section`,
        before: currentlyHidden ? "Hidden" : "Visible",
        after: op.visible ? "Visible" : "Hidden",
        isTextDiff: false,
      };
    }

    case "set_design": {
      const beforeParts: string[] = [];
      const afterParts: string[] = [];
      if (op.patch.fontPairing) {
        beforeParts.push(`Font: ${designConfig.fontPairing}`);
        afterParts.push(`Font: ${op.patch.fontPairing}`);
      }
      if (op.patch.fontSize) {
        beforeParts.push(`Size: ${designConfig.fontSize}`);
        afterParts.push(`Size: ${op.patch.fontSize}`);
      }
      if (op.patch.spacing) {
        beforeParts.push(`Spacing: ${designConfig.spacing}`);
        afterParts.push(`Spacing: ${op.patch.spacing}`);
      }
      if (op.patch.margins) {
        beforeParts.push(`Margins: ${designConfig.margins}`);
        afterParts.push(`Margins: ${op.patch.margins}`);
      }
      if (op.patch.accentColor) {
        beforeParts.push(`Accent: ${accentColor}`);
        afterParts.push(`Accent: ${op.patch.accentColor}`);
      }
      return {
        title: "Update design & layout settings",
        before: beforeParts.join(" · "),
        after: afterParts.join(" · "),
        isTextDiff: false,
      };
    }
  }
}

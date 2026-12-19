"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import {
  normalizeResumeDesign,
  PERSONA_SEEDS,
  resumeDataInputSchema,
  resumeDesignConfigSchema,
  strictAtsFeedbackSchema,
  type ResumeData,
  type ResumeDesignConfig,
} from "@/types/resume";

const themeConfigInputSchema = resumeDesignConfigSchema.extend({
  accentColor: z.string().min(1),
});

const importGuestDraftInputSchema = z.object({
  title: z.string().min(1).max(160),
  templateId: z.string().min(1),
  themeConfig: themeConfigInputSchema,
  targetRole: z.string().optional().default(""),
  jobDescription: z.string().max(50_000).optional().default(""),
  resumeData: resumeDataInputSchema,
});

const updateResumePatchSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  templateId: z.string().min(1).optional(),
  themeConfig: themeConfigInputSchema.optional(),
  targetRole: z.string().optional(),
  companyName: z.string().optional(),
  jobDescription: z.string().max(50_000).optional(),
  atsScore: z.number().int().min(0).max(100).nullable().optional(),
  atsFeedback: strictAtsFeedbackSchema.nullable().optional(),
  content: resumeDataInputSchema.optional(),
});

const createVariantInputSchema = z.object({
  companyName: z.string().min(1).max(120),
  targetRole: z.string().min(1).max(120),
  jobDescription: z.string().max(50_000).optional().default(""),
});

const createFromParsedInputSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  templateId: z.string().min(1).default("white-minimalist-timeline"),
  accentColor: z.string().min(1).default("#334155"),
  jobDescription: z.string().max(50_000).optional().default(""),
  atsScore: z.number().int().min(0).max(100).optional(),
  atsFeedback: strictAtsFeedbackSchema.optional(),
  resumeData: resumeDataInputSchema,
});

function toJsonValue(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function toSafeSlug(fullName: string, idSuffix: string): string {
  const base = fullName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  return `${base || "resume"}-${idSuffix.toLowerCase()}`;
}

export interface SerializedResumeRecord {
  id: string;
  userId: string;
  title: string;
  isMaster: boolean;
  parentResumeId: string | null;
  slug: string | null;
  isPublic: boolean;
  templateId: string;
  accentColor: string;
  designConfig: ResumeDesignConfig;
  targetRole: string;
  companyName: string;
  jobDescription: string;
  atsScore: number | null;
  atsFeedback: unknown;
  content: ResumeData;
  updatedAt: string;
}

export interface PublicResumeRecord {
  id: string;
  title: string;
  slug: string;
  templateId: string;
  accentColor: string;
  designConfig: ResumeDesignConfig;
  targetRole: string;
  content: ResumeData;
  updatedAt: string;
}

function normalizeResumeContent(raw: unknown): ResumeData {
  const parsed = resumeDataInputSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }
  return PERSONA_SEEDS["fullstack-engineer"];
}

function serializeRecord(row: {
  id: string;
  userId: string;
  title: string;
  isMaster: boolean;
  parentResumeId: string | null;
  slug: string | null;
  isPublic: boolean;
  templateId: string;
  themeConfig: unknown;
  targetRole: string | null;
  companyName: string | null;
  jobDescription: string | null;
  atsScore: number | null;
  atsFeedback: unknown;
  content: unknown;
  updatedAt: Date;
}): SerializedResumeRecord {
  const themeParsed = themeConfigInputSchema.safeParse(row.themeConfig);
  const accentColor = themeParsed.success
    ? themeParsed.data.accentColor
    : "#4F46E5";
  const designConfig = normalizeResumeDesign(row.themeConfig, accentColor);
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    isMaster: row.isMaster,
    parentResumeId: row.parentResumeId,
    slug: row.slug,
    isPublic: row.isPublic,
    templateId: row.templateId,
    accentColor,
    designConfig,
    targetRole: row.targetRole ?? "",
    companyName: row.companyName ?? "",
    jobDescription: row.jobDescription ?? "",
    atsScore: row.atsScore,
    atsFeedback: row.atsFeedback,
    content: normalizeResumeContent(row.content),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getUserResumesAction(): Promise<
  | {
      ok: true;
      masterResume: SerializedResumeRecord | null;
      variants: SerializedResumeRecord[];
    }
  | { ok: false; error: string }
> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { ok: false, error: "Authentication required." };
    }

    const rows = await prisma.resume.findMany({
      where: { userId },
      orderBy: [{ isMaster: "desc" }, { updatedAt: "desc" }],
    });

    const serialized = rows.map(serializeRecord);
    const masterResume =
      serialized.find((r) => r.isMaster) ?? serialized[0] ?? null;
    const variants = masterResume
      ? serialized.filter((r) => r.id !== masterResume.id)
      : [];

    return { ok: true, masterResume, variants };
  } catch {
    return {
      ok: false,
      error: "Unable to load your resumes right now. Please try again.",
    };
  }
}

export async function importGuestDraftAction(
  payload: z.infer<typeof importGuestDraftInputSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { ok: false, error: "Please sign in to save your resume." };
    }

    const parsed = importGuestDraftInputSchema.safeParse(payload);
    if (!parsed.success) {
      return { ok: false, error: "Invalid guest resume payload." };
    }

    const existingMaster = await prisma.resume.findFirst({
      where: { userId, isMaster: true },
      select: { id: true },
    });

    const created = await prisma.resume.create({
      data: {
        userId,
        title: parsed.data.title,
        isMaster: !existingMaster,
        templateId: parsed.data.templateId,
        themeConfig: toJsonValue(parsed.data.themeConfig),
        targetRole:
          parsed.data.targetRole || parsed.data.resumeData.personalInfo.role,
        jobDescription: parsed.data.jobDescription,
        content: toJsonValue(parsed.data.resumeData),
      },
      select: { id: true },
    });

    revalidatePath("/dashboard");
    return { ok: true, id: created.id };
  } catch {
    return {
      ok: false,
      error: "Failed to import draft to your account. Please retry.",
    };
  }
}

export async function createResumeFromParsedAction(
  payload: z.infer<typeof createFromParsedInputSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { ok: false, error: "Authentication required." };
    }

    const parsed = createFromParsedInputSchema.safeParse(payload);
    if (!parsed.success) {
      return { ok: false, error: "Invalid parsed resume payload." };
    }

    const existingMaster = await prisma.resume.findFirst({
      where: { userId, isMaster: true },
      select: { id: true },
    });

    const fullName = parsed.data.resumeData.personalInfo.fullName || "Candidate";
    const role = parsed.data.resumeData.personalInfo.role || "Resume";

    const created = await prisma.resume.create({
      data: {
        userId,
        title: parsed.data.title ?? `${fullName} — ${role}`,
        isMaster: !existingMaster,
        templateId: parsed.data.templateId,
        themeConfig: toJsonValue({ accentColor: parsed.data.accentColor }),
        targetRole: role,
        jobDescription: parsed.data.jobDescription,
        atsScore: parsed.data.atsScore ?? null,
        atsFeedback:
          parsed.data.atsFeedback !== undefined
            ? toJsonValue(parsed.data.atsFeedback)
            : undefined,
        content: toJsonValue(parsed.data.resumeData),
      },
      select: { id: true },
    });

    revalidatePath("/dashboard");
    return { ok: true, id: created.id };
  } catch {
    return {
      ok: false,
      error: "Could not save parsed resume to your hub.",
    };
  }
}

export async function getResumeByIdAction(
  id: string
): Promise<
  | { ok: true; resume: SerializedResumeRecord }
  | { ok: false; error: string; notFound?: boolean }
> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { ok: false, error: "Authentication required." };
    }

    let row = await prisma.resume.findFirst({
      where: { id, userId },
    });

    if (!row && id === "master") {
      row = await prisma.resume.findFirst({
        where: { userId, isMaster: true },
        orderBy: { updatedAt: "desc" },
      });

      if (!row) {
        const seed = PERSONA_SEEDS["fullstack-engineer"];
        row = await prisma.resume.create({
          data: {
            userId,
            title: `Master Resume — ${seed.personalInfo.fullName}`,
            isMaster: true,
            templateId: "white-minimalist-timeline",
            themeConfig: toJsonValue({ accentColor: "#334155" }),
            targetRole: seed.personalInfo.role,
            content: toJsonValue(seed),
          },
        });
      }
    }

    if (!row) {
      return { ok: false, error: "Resume not found.", notFound: true };
    }

    return { ok: true, resume: serializeRecord(row) };
  } catch {
    return {
      ok: false,
      error: "Unable to load resume record. Please try again.",
    };
  }
}

export async function updateResumeAction(
  id: string,
  patch: z.infer<typeof updateResumePatchSchema>,
  expectedUpdatedAt: string
): Promise<{ ok: true; updatedAt: string } | { ok: false; error: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { ok: false, error: "Authentication required." };
    }

    const parsed = updateResumePatchSchema.safeParse(patch);
    if (!parsed.success || !z.iso.datetime().safeParse(expectedUpdatedAt).success) {
      return { ok: false, error: "Invalid resume update fields." };
    }

    const existing = await prisma.resume.findFirst({
      where: { id, userId },
      select: { id: true, slug: true },
    });

    if (!existing) {
      return { ok: false, error: "Resume not found or access denied." };
    }

    const data: Prisma.ResumeUpdateInput = {};
    if (parsed.data.title !== undefined) data.title = parsed.data.title;
    if (parsed.data.templateId !== undefined)
      data.templateId = parsed.data.templateId;
    if (parsed.data.themeConfig !== undefined)
      data.themeConfig = toJsonValue(parsed.data.themeConfig);
    if (parsed.data.targetRole !== undefined)
      data.targetRole = parsed.data.targetRole;
    if (parsed.data.companyName !== undefined)
      data.companyName = parsed.data.companyName;
    if (parsed.data.jobDescription !== undefined)
      data.jobDescription = parsed.data.jobDescription;
    if (parsed.data.atsScore !== undefined)
      data.atsScore = parsed.data.atsScore;
    if (parsed.data.atsFeedback !== undefined) {
      data.atsFeedback =
        parsed.data.atsFeedback === null
          ? Prisma.DbNull
          : toJsonValue(parsed.data.atsFeedback);
    }
    if (parsed.data.content !== undefined) {
      data.content = toJsonValue(parsed.data.content);
    }

    const updated = await prisma.resume.update({
      where: { id: existing.id, userId, updatedAt: new Date(expectedUpdatedAt) },
      data,
      select: { updatedAt: true },
    });

    if (existing.slug) {
      revalidatePath(`/r/${existing.slug}`);
    }

    return { ok: true, updatedAt: updated.updatedAt.toISOString() };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return {ok:false,error:"This resume changed in another tab. Copy your unsaved edits before reloading."};
    }
    return {
      ok: false,
      error: "Failed to save resume changes. Please try again.",
    };
  }
}

export async function createTailoredVariantAction(
  parentResumeId: string,
  input: z.infer<typeof createVariantInputSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { ok: false, error: "Authentication required." };
    }

    const parsed = createVariantInputSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid variant details." };
    }

    const parent = await prisma.resume.findFirst({
      where: { id: parentResumeId, userId },
    });

    if (!parent) {
      return { ok: false, error: "Parent resume not found." };
    }

    const variant = await prisma.resume.create({
      data: {
        userId,
        title: `${parsed.data.companyName} — ${parsed.data.targetRole}`,
        isMaster: false,
        parentResumeId: parent.id,
        templateId: parent.templateId,
        themeConfig: toJsonValue(
          parent.themeConfig ?? { accentColor: "#4F46E5" }
        ),
        companyName: parsed.data.companyName,
        targetRole: parsed.data.targetRole,
        jobDescription: parsed.data.jobDescription,
        content: toJsonValue(parent.content),
      },
      select: { id: true },
    });

    revalidatePath("/dashboard");
    return { ok: true, id: variant.id };
  } catch {
    return {
      ok: false,
      error: "Failed to create tailored variant. Please try again.",
    };
  }
}

export async function togglePublicShareAction(
  id: string,
  isPublic: boolean
): Promise<
  { ok: true; isPublic: boolean; slug: string } | { ok: false; error: string }
> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { ok: false, error: "Authentication required." };
    }

    const parsed = z
      .object({ id: z.string().min(1), isPublic: z.boolean() })
      .safeParse({ id, isPublic });

    if (!parsed.success) {
      return { ok: false, error: "Invalid sharing input." };
    }

    const existing = await prisma.resume.findFirst({
      where: { id: parsed.data.id, userId },
      select: { id: true, slug: true, content: true },
    });

    if (!existing) {
      return { ok: false, error: "Resume not found or access denied." };
    }

    const normalizedContent = normalizeResumeContent(existing.content);
    const nextSlug =
      existing.slug ||
      toSafeSlug(
        normalizedContent.personalInfo.fullName,
        existing.id.slice(-6)
      );

    const updated = await prisma.resume.update({
      where: { id: existing.id },
      data: {
        isPublic: parsed.data.isPublic,
        slug: nextSlug,
      },
      select: { isPublic: true, slug: true },
    });

    revalidatePath("/dashboard");
    if (updated.slug) {
      revalidatePath(`/r/${updated.slug}`);
    }

    return {
      ok: true,
      isPublic: updated.isPublic,
      slug: updated.slug ?? nextSlug,
    };
  } catch {
    return {
      ok: false,
      error: "Failed to update public link setting.",
    };
  }
}

export async function deleteResumeAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { ok: false, error: "Authentication required." };
    }

    if (typeof id !== "string" || !id) return { ok: false, error: "Invalid resume." };
    const existing = await prisma.$transaction(async (tx) => {
      const row = await tx.resume.findFirst({
        where: { id, userId },
        select: { slug: true, isMaster: true },
      });
      if (!row) return null;
      await tx.resume.delete({ where: { id, userId } });
      if (row.isMaster) {
        const next = await tx.resume.findFirst({
          where: { userId },
          orderBy: [{ isMaster: "desc" }, { updatedAt: "desc" }],
          select: { id: true, isMaster: true },
        });
        if (next && !next.isMaster) {
          await tx.resume.update({
            where: { id: next.id, userId },
            data: { isMaster: true, parentResumeId: null },
          });
        }
      }
      return row;
    });
    if (!existing) return { ok: false, error: "Resume not found or access denied." };

    revalidatePath("/dashboard");
    if (existing.slug) {
      revalidatePath(`/r/${existing.slug}`);
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Failed to delete resume. Please try again.",
    };
  }
}

/**
 * Authenticated read helper for `/r/[slug]`.
 * Only returns resumes where `isPublic: true` and explicitly strips private fields
 * (`userId`, `jobDescription`, `atsFeedback`, `atsScore`).
 */
export async function getPublicResumeBySlugAction(
  slug: string
): Promise<PublicResumeRecord | null> {
  try {
    if (!(await auth()).userId) return null;
    const cleanSlug = slug.trim();
    if (!cleanSlug) return null;

    const row = await prisma.resume.findFirst({
      where: {
        slug: cleanSlug,
        isPublic: true,
      },
      select: {
        id: true,
        title: true,
        slug: true,
        templateId: true,
        themeConfig: true,
        targetRole: true,
        content: true,
        updatedAt: true,
      },
    });

    if (!row || !row.slug) return null;

    const themeParsed = themeConfigInputSchema.safeParse(row.themeConfig);
    const accentColor = themeParsed.success
      ? themeParsed.data.accentColor
      : "#4F46E5";

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      templateId: row.templateId,
      accentColor,
      designConfig: normalizeResumeDesign(row.themeConfig, accentColor),
      targetRole: row.targetRole ?? "",
      content: normalizeResumeContent(row.content),
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch {
    return null;
  }
}

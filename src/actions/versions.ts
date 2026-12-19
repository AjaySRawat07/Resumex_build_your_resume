"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import type { Prisma } from "@/generated/prisma/client";
import {
  normalizeResumeDesign,
  resumeDataInputSchema,
  resumeDesignConfigSchema,
} from "@/types/resume";
import { rulesReport, type ResumeSnapshot } from "@/lib/tailoring";

const snapshotSchema = z.object({
  title: z.string().max(160),
  templateId: z.string().max(100),
  accentColor: z.string().regex(/^#[a-f0-9]{6}$/i),
  designConfig: resumeDesignConfigSchema,
  jobDescription: z.string().max(50000),
  data: resumeDataInputSchema,
});
const commandSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("save"),
    label: z.string().trim().min(1).max(72),
  }),
  z.object({ kind: z.literal("restore"), versionId: z.string().min(1) }),
  z.object({ kind: z.literal("tailor"), data: resumeDataInputSchema }),
]);
export type VersionCommand = z.infer<typeof commandSchema>;
const unavailable =
  "Version history is unavailable. Check that the version table is installed and try again.";
const conflict =
  "This resume changed since you opened it. Reload the editor before trying again.";
const orderBy = [{ createdAt: "desc" as const }, { id: "desc" as const }];
const json = (v: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(v));

export async function listResumeVersionsAction(resumeId: string) {
  const { userId } = await auth();
  if (!userId || typeof resumeId !== "string" || !resumeId)
    return { ok: false as const, error: "Sign in to view versions." };
  try {
    const versions = await prisma.resumeVersion.findMany({
      where: { resumeId, resume: { userId } },
      orderBy,
      take: 20,
      select: { id: true, createdAt: true, label: true, score: true },
    });
    return {
      ok: true as const,
      versions: versions.map((v) => ({
        ...v,
        createdAt: v.createdAt.toISOString(),
      })),
    };
  } catch {
    return { ok: false as const, error: unavailable };
  }
}

export async function previewResumeVersionAction(resumeId: string, id: string) {
  const { userId } = await auth();
  if (!userId || typeof resumeId !== "string" || typeof id !== "string")
    return { ok: false as const, error: "Sign in to view versions." };
  try {
    const version = await prisma.resumeVersion.findFirst({
      where: { resumeId, id, resume: { userId } },
      select: { snapshot: true },
    });
    const parsed = snapshotSchema.safeParse(version?.snapshot);
    if (!parsed.success)
      return {
        ok: false as const,
        error: "This version is no longer available.",
      };
    return { ok: true as const, snapshot: parsed.data };
  } catch {
    return { ok: false as const, error: unavailable };
  }
}

export async function commitResumeVersionAction(
  resumeId: string,
  expected: string,
  command: VersionCommand
) {
  const { userId } = await auth();
  const checked = commandSchema.safeParse(command);
  if (
    !userId ||
    typeof resumeId !== "string" ||
    !resumeId ||
    !checked.success ||
    !z.iso.datetime().safeParse(expected).success
  )
    return { ok: false as const, error: "Invalid version request." };
  const task = checked.data;
  try {
    const result = await prisma.$transaction(async (tx) => {
      const row = await tx.resume.findFirst({
        where: { id: resumeId, userId, updatedAt: new Date(expected) },
      });
      if (!row) return { ok: false as const, error: conflict };
      const designConfig = normalizeResumeDesign(row.themeConfig, "#4F46E5");
      const current = snapshotSchema.parse({
        title: row.title,
        templateId: row.templateId,
        accentColor: designConfig.accentColor,
        designConfig,
        jobDescription: row.jobDescription ?? "",
        data: row.content,
      });
      const save = async (snapshot: ResumeSnapshot, label: string) => {
        await tx.resumeVersion.create({
          data: {
            resumeId,
            label,
            snapshot: json(snapshot),
            score: rulesReport(snapshot.data, snapshot.jobDescription).score,
          },
        });
      };
      let updatedAt = expected;
      let next: ResumeSnapshot = current;
      if (task.kind === "save") {
        await save(current, task.label);
      } else {
        if (task.kind === "restore") {
          const version = await tx.resumeVersion.findFirst({
            where: { id: task.versionId, resumeId, resume: { userId } },
            select: { snapshot: true },
          });
          if (!version)
            return {
              ok: false as const,
              error: "This version is no longer available.",
            };
          next = snapshotSchema.parse(version.snapshot);
        } else {
          next = { ...current, data: task.data };
        }
        const review = rulesReport(next.data, next.jobDescription);
        // Compare-and-swap before writing the backup. Both changes commit together.
        const changed = await tx.resume.updateMany({
          where: { id: resumeId, userId, updatedAt: row.updatedAt },
          data: {
            title: next.title,
            templateId: next.templateId,
            themeConfig: json({
              ...next.designConfig,
              accentColor: next.accentColor,
            }),
            jobDescription: next.jobDescription,
            content: json(next.data),
            atsScore: review.score,
            atsFeedback: json(review),
          },
        });
        if (!changed.count) return { ok: false as const, error: conflict };
        const saved = await tx.resume.findUniqueOrThrow({
          where: { id: resumeId, userId },
          select: { updatedAt: true },
        });
        updatedAt = saved.updatedAt.toISOString();
        await save(
          current,
          task.kind === "restore" ? "Before restore" : "Before tailoring"
        );
        if (task.kind === "tailor") await save(next, "Approved tailoring");
      }
      const expired = await tx.resumeVersion.findMany({
        where: { resumeId },
        orderBy,
        skip: 20,
        select: { id: true },
      });
      if (expired.length)
        await tx.resumeVersion.deleteMany({
          where: { resumeId, id: { in: expired.map((v) => v.id) } },
        });
      return { ok: true as const, snapshot: next, updatedAt, slug: row.slug };
    });
    if (result.ok && task.kind !== "save") {
      revalidatePath("/dashboard");
      if (result.slug) revalidatePath("/r/" + result.slug);
    }
    return result;
  } catch {
    return { ok: false as const, error: unavailable };
  }
}

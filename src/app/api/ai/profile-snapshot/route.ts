import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import {
  checkSnapshotBatchAllowance,
  MAX_SNAPSHOT_BYTES,
  recordSnapshotBatchSource,
  validateSnapshotImage,
} from "@/server/ai/profile-image";
import {
  buildProfileSnapshotPrompt,
  PROFILE_SNAPSHOT_RESPONSE_SCHEMA,
  PROFILE_TRANSCRIBE_PROMPT_VERSION,
  rawSnapshotExtractionSchema,
  verifySnapshotExtraction,
} from "@/server/ai/profile-review";
import { enforceAuthenticatedAiQuota } from "@/server/ai/rateLimit";
import { runStructuredGeminiJson } from "@/server/ai/structured-runner";
import { logFailure } from "@/server/security/sanitize-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_FIELDS = new Set([
  "image",
  "platform",
  "sourceId",
  "sourceLabel",
  "batchId",
]);

const metaSchema = z.object({
  platform: z.enum(["linkedin", "naukri"]),
  sourceId: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9:_-]+$/, "Invalid source ID."),
  sourceLabel: z.string().trim().min(1).max(60).optional(),
  batchId: z
    .string()
    .trim()
    .min(4)
    .max(80)
    .regex(/^[a-zA-Z0-9:_-]+$/, "Invalid batch ID.")
    .optional(),
});

export async function POST(request: Request) {
  const requestId = randomUUID();
  let stage = "auth";

  function fail(
    status: number,
    code: string,
    error: string,
    cause?: unknown,
    retryAfterSeconds?: number
  ) {
    logFailure(stage, code, error, requestId, cause);
    const headers = new Headers({ "Cache-Control": "no-store" });
    if (retryAfterSeconds) {
      headers.set("Retry-After", String(retryAfterSeconds));
    }
    return NextResponse.json({ error, code, requestId }, { status, headers });
  }

  try {
    const { userId } = await auth();
    if (!userId) {
      return fail(401, "UNAUTHORIZED", "Sign in to read profile screenshots.");
    }

    stage = "multipart";
    const contentLength = Number(request.headers.get("content-length"));
    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_SNAPSHOT_BYTES + 128 * 1024
    ) {
      return fail(
        413,
        "IMAGE_TOO_LARGE",
        "Keep each screenshot at 3 MB or smaller."
      );
    }

    const form = await request.formData().catch(() => null);
    if (
      !form ||
      [...form.keys()].some((k) => !ALLOWED_FIELDS.has(k)) ||
      [...ALLOWED_FIELDS].some((k) => form.getAll(k).length > 1)
    ) {
      return fail(
        400,
        "INVALID_INPUT",
        "Send one screenshot image with platform and sourceId."
      );
    }

    const imageField = form.get("image");
    if (!(imageField instanceof File)) {
      return fail(400, "INVALID_INPUT", "Attach a screenshot image file.");
    }

    const meta = metaSchema.safeParse({
      platform: form.get("platform"),
      sourceId: form.get("sourceId"),
      sourceLabel: form.get("sourceLabel") ?? undefined,
      batchId: form.get("batchId") ?? undefined,
    });
    if (!meta.success) {
      return fail(
        400,
        "INVALID_INPUT",
        meta.error.issues[0]?.message ?? "Invalid screenshot metadata.",
        meta.error
      );
    }

    stage = "image-validation";
    if (imageField.size > MAX_SNAPSHOT_BYTES) {
      return fail(
        413,
        "IMAGE_TOO_LARGE",
        "Keep each screenshot at 3 MB or smaller."
      );
    }

    const buffer = Buffer.from(await imageField.arrayBuffer());
    const validatedImage = validateSnapshotImage(buffer);
    if (!validatedImage.ok) {
      const status =
        validatedImage.code === "IMAGE_TOO_LARGE"
          ? 413
          : validatedImage.code === "IMAGE_DIMENSIONS_EXCEEDED"
            ? 422
            : 400;
      return fail(status, validatedImage.code, validatedImage.error);
    }

    stage = "quota";
    const batchId = meta.data.batchId ?? meta.data.sourceId;
    const batchCheck = checkSnapshotBatchAllowance({
      userId,
      batchId,
      sourceId: meta.data.sourceId,
    });
    if (!batchCheck.allowed) {
      return fail(
        429,
        "BATCH_LIMIT_REACHED",
        batchCheck.error ?? "Too many screenshots in this batch."
      );
    }

    if (batchCheck.needsQuotaCharge) {
      const quota = await enforceAuthenticatedAiQuota(userId);
      if (!quota.allowed) {
        return fail(
          429,
          "RATE_LIMITED",
          "Daily AI limit reached. You can still enter or edit your profile sections manually.",
          undefined,
          quota.retryAfterSeconds
        );
      }
    }

    recordSnapshotBatchSource({
      userId,
      batchId,
      sourceId: meta.data.sourceId,
    });

    stage = "provider";
    const prompt = buildProfileSnapshotPrompt({
      platform: meta.data.platform,
      sourceId: meta.data.sourceId,
    });

    const aiResult = await runStructuredGeminiJson({
      userId,
      feature: `profile_snapshot_${meta.data.platform}`,
      prompt,
      inlineImage: {
        mimeType: validatedImage.image.mimeType,
        data: validatedImage.image.base64,
      },
      systemTask: "profile_transcribe",
      responseSchema: PROFILE_SNAPSHOT_RESPONSE_SCHEMA,
      zodSchema: rawSnapshotExtractionSchema,
      temperature: 0.1,
      timeoutMs: 18_000,
      signal: request.signal,
    });

    if (!aiResult.ok) {
      return fail(
        503,
        "AI_UNAVAILABLE",
        "Could not read this screenshot right now. Replace the image or enter the section text manually."
      );
    }

    stage = "verification";
    const verified = verifySnapshotExtraction({
      platform: meta.data.platform,
      sourceId: meta.data.sourceId,
      sourceLabel: meta.data.sourceLabel || "Screenshot",
      raw: aiResult.data,
    });

    return NextResponse.json(
      {
        sourceId: meta.data.sourceId,
        imageKind: verified.imageKind,
        visibleHandle: verified.visibleHandle,
        excerpts: verified.excerpts,
        promptVersion: PROFILE_TRANSCRIBE_PROMPT_VERSION,
        requestId,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return fail(
      503,
      "SERVICE_UNAVAILABLE",
      "Screenshot reading is temporarily unavailable. You can still enter your profile text manually.",
      error
    );
  }
}

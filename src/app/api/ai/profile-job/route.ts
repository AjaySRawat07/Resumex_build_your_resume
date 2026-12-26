import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import {
  extractDeterministicJobRequirements,
  jobRequirementsResponseSchema,
  verifyJobRequirements,
} from "@/lib/profile-job";
import { isUrlOnlyText, PROFILE_FIELD_LIMITS } from "@/lib/profile-review";
import {
  buildProfileJobPrompt,
  PROFILE_JOB_PROMPT_VERSION,
  PROFILE_JOB_RESPONSE_SCHEMA,
} from "@/server/ai/profile-review";
import { enforceAuthenticatedAiQuota } from "@/server/ai/rateLimit";
import { runStructuredGeminiJson } from "@/server/ai/structured-runner";
import { logFailure } from "@/server/security/sanitize-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const jobRequestSchema = z.object({
  targetRole: z
    .string()
    .transform((v) => v.replace(/\s+/g, " ").trim())
    .refine((v) => v.length >= 2 && v.length <= PROFILE_FIELD_LIMITS.targetRole, {
      message: "Enter a target role between 2 and 120 characters.",
    })
    .refine((v) => !isUrlOnlyText(v), {
      message: "Enter a role title, not a URL.",
    }),
  jobDescription: z
    .string()
    .transform((v) => v.replace(/\r\n?/g, "\n").trim())
    .refine((v) => v.length >= 20, {
      message: "Paste at least 20 characters of the job posting.",
    })
    .refine((v) => v.length <= PROFILE_FIELD_LIMITS.jobDescription, {
      message: `Job description must be ${PROFILE_FIELD_LIMITS.jobDescription.toLocaleString("en-US")} characters or fewer.`,
    })
    .refine((v) => !isUrlOnlyText(v), {
      message: "Paste the job description text, not a job link.",
    }),
});

export async function POST(request: Request) {
  const requestId = randomUUID();
  let stage = "auth";

  function fail(
    status: number,
    code: string,
    error: string,
    cause?: unknown,
    retryAfterSeconds?: number,
    extra?: Record<string, unknown>
  ) {
    logFailure(stage, code, error, requestId, cause);
    const headers = new Headers({ "Cache-Control": "no-store" });
    if (retryAfterSeconds) {
      headers.set("Retry-After", String(retryAfterSeconds));
    }
    return NextResponse.json(
      { error, code, requestId, ...extra },
      { status, headers }
    );
  }

  try {
    const { userId } = await auth();
    if (!userId) {
      return fail(401, "UNAUTHORIZED", "Sign in to extract job requirements.");
    }

    stage = "validation";
    const contentLength = Number(request.headers.get("content-length"));
    if (
      Number.isFinite(contentLength) &&
      contentLength > PROFILE_FIELD_LIMITS.jobDescription * 2 + 4_096
    ) {
      return fail(413, "REQUEST_TOO_LARGE", "Job description exceeds maximum size.");
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch (error) {
      return fail(400, "INVALID_JSON", "Send valid JSON for job analysis.", error);
    }

    const parsed = jobRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return fail(
        400,
        "INVALID_INPUT",
        parsed.error.issues[0]?.message ?? "Check the target role and job description.",
        parsed.error
      );
    }

    const { targetRole, jobDescription } = parsed.data;
    const fallbackRequirements = extractDeterministicJobRequirements(jobDescription);

    stage = "quota";
    const quota = await enforceAuthenticatedAiQuota(userId);
    if (!quota.allowed) {
      return fail(
        429,
        "RATE_LIMITED",
        "Daily AI limit reached. You can still confirm or edit the extracted criteria manually.",
        undefined,
        quota.retryAfterSeconds,
        { fallbackRequirements }
      );
    }

    stage = "provider";
    const prompt = buildProfileJobPrompt({ targetRole, jobDescription });
    const aiResult = await runStructuredGeminiJson({
      userId,
      feature: "profile_job_requirements",
      prompt,
      systemTask: "profile_job_requirements",
      responseSchema: PROFILE_JOB_RESPONSE_SCHEMA,
      zodSchema: jobRequirementsResponseSchema,
      temperature: 0.1,
      timeoutMs: 18_000,
      signal: request.signal,
    });

    if (!aiResult.ok) {
      return fail(
        503,
        "AI_UNAVAILABLE",
        "Could not extract job requirements with AI right now. Review or edit the local criteria list instead.",
        undefined,
        undefined,
        { fallbackRequirements }
      );
    }

    stage = "verification";
    const verified = verifyJobRequirements({
      jobDescription,
      rawRequirements: aiResult.data.requirements,
    });

    return NextResponse.json(
      {
        requirements: verified.requirements,
        rejectedCount: verified.rejectedCount,
        flaggedTooMany: verified.flaggedTooMany,
        promptVersion: PROFILE_JOB_PROMPT_VERSION,
        requestId,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return fail(
      503,
      "SERVICE_UNAVAILABLE",
      "Job analysis is temporarily unavailable. You can still review your profile against the target role.",
      error
    );
  }
}

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import {
  PROFILE_FIELD_LIMITS,
  profileReviewAiRequestSchema,
} from "@/lib/profile-review";
import {
  aiProfileSuggestionsSchema,
  buildLinkedInProfilePrompt,
  buildNaukriProfilePrompt,
  PROFILE_COACH_PROMPT_VERSION,
  PROFILE_REVIEW_RESPONSE_SCHEMA,
  verifyProfileSuggestions,
} from "@/server/ai/profile-review";
import { enforceAuthenticatedAiQuota } from "@/server/ai/rateLimit";
import { runStructuredGeminiJson } from "@/server/ai/structured-runner";
import { prisma } from "@/server/db/prisma";
import { logFailure } from "@/server/security/sanitize-error";
import { resumeDataInputSchema, type ResumeData } from "@/types/resume";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = PROFILE_FIELD_LIMITS.totalRequestChars * 2 + 16_384;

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
      return fail(401, "UNAUTHORIZED", "Sign in to request profile edit suggestions.");
    }

    stage = "validation";
    const contentLength = Number(request.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return fail(413, "REQUEST_TOO_LARGE", "Profile request exceeds maximum allowed size.");
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch (error) {
      return fail(400, "INVALID_JSON", "Send valid JSON for profile review.", error);
    }

    const parsed = profileReviewAiRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return fail(
        400,
        "INVALID_INPUT",
        first?.message ?? "Check your profile fields and try again.",
        parsed.error
      );
    }

    const {
      draft,
      selectedSections,
      draftFingerprint,
      approvedEvidence,
      includeResumeEvidence,
      confirmedRequirements,
      failedChecks,
    } = parsed.data;

    stage = "resume-ownership";
    let confirmedResume: ResumeData | null = null;
    if (draft.selectedResumeId && includeResumeEvidence !== false) {
      const record = await prisma.resume.findFirst({
        where: { id: draft.selectedResumeId, userId },
        select: { id: true, content: true },
      });
      if (!record) {
        return fail(
          403,
          "RESUME_FORBIDDEN",
          "The selected saved resume was not found in your account."
        );
      }
      const resumeParsed = resumeDataInputSchema.safeParse(record.content);
      if (resumeParsed.success) {
        confirmedResume = resumeParsed.data;
      }
    }

    stage = "quota";
    const quota = await enforceAuthenticatedAiQuota(userId);
    if (!quota.allowed) {
      return fail(
        429,
        "RATE_LIMITED",
        "Daily AI suggestion limit reached. Your rule-based score and manual editing remain available.",
        undefined,
        quota.retryAfterSeconds
      );
    }

    stage = "provider";
    const promptParams = {
      draft,
      selectedSections,
      approvedEvidence,
      confirmedResume,
      includeResumeEvidence,
      confirmedRequirements,
      failedChecks,
    };
    const prompt =
      draft.platform === "linkedin"
        ? buildLinkedInProfilePrompt(promptParams)
        : buildNaukriProfilePrompt(promptParams);

    const aiResult = await runStructuredGeminiJson({
      userId,
      feature: `profile_review_${draft.platform}`,
      prompt,
      systemTask: "profile_coach",
      responseSchema: PROFILE_REVIEW_RESPONSE_SCHEMA,
      zodSchema: aiProfileSuggestionsSchema,
      temperature: 0.2,
      signal: request.signal,
    });

    if (!aiResult.ok) {
      return fail(503, "AI_UNAVAILABLE", aiResult.error);
    }

    stage = "grounding";
    const verified = verifyProfileSuggestions({
      draft,
      selectedSections,
      approvedEvidence,
      confirmedResume,
      includeResumeEvidence,
      proposals: aiResult.data.suggestions,
    });

    return NextResponse.json(
      {
        suggestions: verified.suggestions,
        rejectedCount: verified.rejectedCount,
        promptVersion: PROFILE_COACH_PROMPT_VERSION,
        requestId,
        draftFingerprint,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return fail(
      503,
      "SERVICE_UNAVAILABLE",
      "Profile suggestions are temporarily unavailable. Your draft and rule-based score are kept.",
      error
    );
  }
}

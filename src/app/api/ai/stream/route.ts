import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { AI_MODEL, getGeminiClient } from "@/server/ai/client";
import {
  buildBulletRewritePrompt,
  buildCoverLetterPrompt,
  buildSummaryPrompt,
  RESUMIX_SYSTEM_INSTRUCTION,
} from "@/server/ai/prompts";
import {
  enforceAuthenticatedAiQuota,
  USER_DAILY_AI_LIMIT,
} from "@/server/ai/rateLimit";
import { sanitizeResumeForPrompt } from "@/server/ai/sanitize-prompt-data";
import { logAiUsage } from "@/server/ai/telemetry";
import { prisma } from "@/server/db/prisma";
import { resumeDataInputSchema } from "@/types/resume";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const streamRequestSchema = z.discriminatedUnion("feature", [
  z.object({
    feature: z.literal("summary"),
    resumeData: resumeDataInputSchema,
    targetRole: z.string().trim().min(1).max(160),
    jobDescription: z.string().max(10_000).optional(),
  }),
  z.object({
    feature: z.literal("bullet"),
    bullet: z.string().trim().min(4).max(1000),
    role: z.string().trim().min(1).max(160),
    tone: z.enum(["impact", "concise", "leadership"]).default("impact"),
    jobDescription: z.string().max(10_000).optional(),
  }),
  z.object({
    feature: z.literal("cover_letter"),
    resumeId: z.string().trim().min(1).max(80),
  }),
]);

export async function POST(request: Request) {
  const startedAt = Date.now();

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in to stream AI suggestions." },
      { status: 401 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = streamRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid streaming request input.",
      },
      { status: 400 }
    );
  }

  const featureName = `stream_${parsed.data.feature}`;
  const quota = await enforceAuthenticatedAiQuota(userId);
  if (!quota.allowed) {
    await logAiUsage({
      userId,
      feature: featureName,
      latencyMs: Date.now() - startedAt,
      tokens: 0,
      status: "rate_limited",
    });
    return NextResponse.json(
      {
        error: `You've used all ${USER_DAILY_AI_LIMIT} free AI actions for today. Try again tomorrow.`,
      },
      { status: 429 }
    );
  }

  let prompt = "";
  if (parsed.data.feature === "summary") {
    const safeResume = sanitizeResumeForPrompt(parsed.data.resumeData);
    prompt = buildSummaryPrompt({
      promptSafeResumeJson: JSON.stringify(safeResume),
      targetRole: parsed.data.targetRole,
      jobDescription: parsed.data.jobDescription,
      singleStream: true,
    });
  } else if (parsed.data.feature === "bullet") {
    prompt = buildBulletRewritePrompt({
      bullet: parsed.data.bullet,
      role: parsed.data.role,
      tone: parsed.data.tone,
      jobDescription: parsed.data.jobDescription,
    });
  } else {
    const resume = await prisma.resume.findFirst({
      where: { id: parsed.data.resumeId, userId },
      select: {
        title: true,
        companyName: true,
        targetRole: true,
        jobDescription: true,
        content: true,
      },
    });
    if (!resume) {
      return NextResponse.json(
        { error: "Resume not found or access denied." },
        { status: 404 }
      );
    }
    const safeResume = sanitizeResumeForPrompt(resume.content);
    prompt = buildCoverLetterPrompt({
      promptSafeResumeJson: JSON.stringify(safeResume),
      companyName: resume.companyName || "the hiring team",
      targetRole: resume.targetRole || resume.title,
      jobDescription: resume.jobDescription || undefined,
      streamPlainText: true,
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let totalTokens = 0;
      let aborted = false;

      const onAbort = () => {
        aborted = true;
      };
      request.signal.addEventListener("abort", onAbort);

      try {
        const ai = getGeminiClient();
        const responseStream = await ai.models.generateContentStream({
          model: AI_MODEL,
          contents: prompt,
          config: {
            systemInstruction: RESUMIX_SYSTEM_INSTRUCTION,
            temperature: parsed.data.feature === "cover_letter" ? 0.4 : 0.3,
          },
        });

        for await (const chunk of responseStream) {
          if (aborted || request.signal.aborted) {
            aborted = true;
            break;
          }
          if (chunk.usageMetadata?.totalTokenCount) {
            totalTokens = chunk.usageMetadata.totalTokenCount;
          }
          const delta = chunk.text;
          if (delta) {
            controller.enqueue(encoder.encode(delta));
          }
        }

        await logAiUsage({
          userId,
          feature: featureName,
          latencyMs: Date.now() - startedAt,
          tokens: totalTokens,
          status: aborted ? "aborted" : "ok",
        });

        controller.close();
      } catch {
        await logAiUsage({
          userId,
          feature: featureName,
          latencyMs: Date.now() - startedAt,
          tokens: totalTokens,
          status: aborted ? "aborted" : "error",
        });

        if (!aborted) {
          controller.error(new Error("AI stream interrupted."));
        } else {
          try {
            controller.close();
          } catch {
            // Stream already closed
          }
        }
      } finally {
        request.signal.removeEventListener("abort", onAbort);
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

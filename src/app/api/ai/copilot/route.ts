import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import {
  MAX_COPILOT_TURNS,
  parseRawCopilotOperations,
  validateCopilotOperations,
} from "@/lib/copilot-ops";
import { AI_MODEL, getGeminiClient } from "@/server/ai/client";
import {
  buildCopilotExplanationPrompt,
  buildCopilotOperationsPrompt,
  buildCopilotResumeSnapshot,
  COPILOT_GEMINI_RESPONSE_SCHEMA,
} from "@/server/ai/copilot-prompts";
import { RESUMIX_SYSTEM_INSTRUCTION } from "@/server/ai/prompts";
import {
  enforceAuthenticatedAiQuota,
  USER_DAILY_AI_LIMIT,
} from "@/server/ai/rateLimit";
import { logAiUsage } from "@/server/ai/telemetry";
import {
  resumeDataInputSchema,
  resumeDesignConfigSchema,
} from "@/types/resume";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const copilotRequestSchema = z.object({
  command: z.string().trim().min(2).max(500),
  resumeData: resumeDataInputSchema,
  designConfig: resumeDesignConfigSchema,
  jobDescription: z.string().max(10_000).optional(),
  turnCount: z.number().int().min(0).max(MAX_COPILOT_TURNS),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(600),
      })
    )
    .max(16)
    .default([]),
});

const OPS_TIMEOUT_MS = 20_000;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("AI_REQUEST_TIMEOUT")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  const startedAt = Date.now();

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in to use Resumix Copilot." },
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

  const parsed = copilotRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid Copilot request input.",
      },
      { status: 400 }
    );
  }

  if (parsed.data.turnCount >= MAX_COPILOT_TURNS) {
    return NextResponse.json(
      {
        error: `Conversation limit reached (${MAX_COPILOT_TURNS} turns). Click New chat to start a fresh thread.`,
      },
      { status: 400 }
    );
  }

  const quota = await enforceAuthenticatedAiQuota(userId);
  if (!quota.allowed) {
    await logAiUsage({
      userId,
      feature: "copilot",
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

  const copilotResumeJson = buildCopilotResumeSnapshot(parsed.data.resumeData);
  const designConfigJson = JSON.stringify(parsed.data.designConfig);

  const explanationPrompt = buildCopilotExplanationPrompt({
    copilotResumeJson,
    designConfigJson,
    jobDescription: parsed.data.jobDescription,
    command: parsed.data.command,
    history: parsed.data.history,
  });

  const operationsPrompt = buildCopilotOperationsPrompt({
    copilotResumeJson,
    designConfigJson,
    jobDescription: parsed.data.jobDescription,
    command: parsed.data.command,
    history: parsed.data.history,
  });

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let totalTokens = 0;
      let aborted = false;

      const emit = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      };

      const onAbort = () => {
        aborted = true;
      };
      request.signal.addEventListener("abort", onAbort);

      try {
        const ai = getGeminiClient();

        // Stage 1: Stream concise plain-text explanation
        const explainStream = await ai.models.generateContentStream({
          model: AI_MODEL,
          contents: explanationPrompt,
          config: {
            systemInstruction: RESUMIX_SYSTEM_INSTRUCTION,
            temperature: 0.3,
          },
        });

        for await (const chunk of explainStream) {
          if (aborted || request.signal.aborted) {
            aborted = true;
            break;
          }
          if (chunk.usageMetadata?.totalTokenCount) {
            totalTokens = Math.max(
              totalTokens,
              chunk.usageMetadata.totalTokenCount
            );
          }
          if (chunk.text) {
            emit({ type: "explanation_delta", text: chunk.text });
          }
        }

        if (aborted || request.signal.aborted) {
          await logAiUsage({
            userId,
            feature: "copilot",
            latencyMs: Date.now() - startedAt,
            tokens: totalTokens,
            status: "aborted",
          });
          controller.close();
          return;
        }

        // Stage 2: Generate structured typed edit operations (with 503 + schema retry)
        const generateOps = async (contents: string) => {
          const invoke = () =>
            withTimeout(
              ai.models.generateContent({
                model: AI_MODEL,
                contents,
                config: {
                  systemInstruction: RESUMIX_SYSTEM_INSTRUCTION,
                  responseMimeType: "application/json",
                  responseSchema: COPILOT_GEMINI_RESPONSE_SCHEMA,
                  temperature: 0.2,
                },
              }),
              OPS_TIMEOUT_MS
            );

          try {
            return await invoke();
          } catch (err) {
            const msg = err instanceof Error ? err.message : "";
            if (/(503|UNAVAILABLE|high demand|overloaded)/i.test(msg)) {
              await new Promise((r) => setTimeout(r, 1200));
              return await invoke();
            }
            throw err;
          }
        };

        const firstOpsResp = await generateOps(operationsPrompt);
        totalTokens += firstOpsResp.usageMetadata?.totalTokenCount ?? 0;

        let rawOpsJson: unknown = null;
        let repaired = false;
        try {
          rawOpsJson = JSON.parse(firstOpsResp.text?.trim() || "{}");
        } catch {
          rawOpsJson = null;
        }

        const isValidEnvelope = (val: unknown): boolean =>
          Boolean(
            val &&
              typeof val === "object" &&
              (Array.isArray((val as { operations?: unknown }).operations) ||
                Array.isArray(
                  (val as { replaceTextOps?: unknown }).replaceTextOps
                ))
          );

        if (!isValidEnvelope(rawOpsJson)) {
          repaired = true;
          const retryResp = await generateOps(
            `${operationsPrompt}\n\nYour previous response was not valid JSON. Return ONLY valid JSON matching the schema.`
          );
          totalTokens += retryResp.usageMetadata?.totalTokenCount ?? 0;
          try {
            rawOpsJson = JSON.parse(retryResp.text?.trim() || "{}");
          } catch {
            rawOpsJson = {
              replaceTextOps: [],
              reorderSectionOps: [],
              toggleSectionOps: [],
              setDesignOps: [],
            };
          }
        }

        const parsedOps = parseRawCopilotOperations(rawOpsJson);
        const validated = validateCopilotOperations(
          parsedOps.operations,
          parsed.data.resumeData
        );

        emit({
          type: "operations",
          operations: validated.validOps,
          rejectedCount: parsedOps.rejectedCount + validated.rejectedCount,
        });

        await logAiUsage({
          userId,
          feature: "copilot",
          latencyMs: Date.now() - startedAt,
          tokens: totalTokens,
          status: repaired ? "repaired" : "ok",
        });

        controller.close();
      } catch (err) {
        const isTimeout =
          err instanceof Error && err.message === "AI_REQUEST_TIMEOUT";
        await logAiUsage({
          userId,
          feature: "copilot",
          latencyMs: Date.now() - startedAt,
          tokens: totalTokens,
          status: aborted ? "aborted" : isTimeout ? "timeout" : "error",
        });

        if (!aborted) {
          emit({
            type: "error",
            error: isTimeout
              ? "Copilot timed out while drafting edits. Please retry."
              : "Copilot could not complete that command right now. Please retry.",
          });
        }
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      } finally {
        request.signal.removeEventListener("abort", onAbort);
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
    },
  });
}

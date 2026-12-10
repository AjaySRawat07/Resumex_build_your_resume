import "server-only";

import type { Schema } from "@google/genai";
import type { z } from "zod";
import { AI_MODEL, getGeminiClient } from "@/server/ai/client";
import { RESUMIX_SYSTEM_INSTRUCTION } from "@/server/ai/prompts";
import { logAiUsage } from "@/server/ai/telemetry";

const DEFAULT_TIMEOUT_MS = 20_000;

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("AI_REQUEST_TIMEOUT"));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface RunStructuredJsonParams<T> {
  userId: string;
  feature: string;
  prompt: string;
  responseSchema: Schema;
  zodSchema: z.ZodType<T>;
  temperature?: number;
  timeoutMs?: number;
}

export type RunStructuredJsonResult<T> =
  | { ok: true; data: T; latencyMs: number; tokens: number; repaired: boolean }
  | { ok: false; error: string };

/**
 * Executes a Gemini structured JSON request with:
 * - Strict `systemInstruction` fencing
 * - Hard request timeout (default 20s)
 * - Zod validation + 1 automatic repair retry on schema failure
 * - Non-blocking `AiUsageLog` telemetry (feature, latencyMs, tokens, status)
 */
export async function runStructuredGeminiJson<T>({
  userId,
  feature,
  prompt,
  responseSchema,
  zodSchema,
  temperature = 0.3,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: RunStructuredJsonParams<T>): Promise<RunStructuredJsonResult<T>> {
  const startedAt = Date.now();
  let totalTokens = 0;

  try {
    const ai = getGeminiClient();

    const invokeOnce = async (contents: string) => {
      const attemptCall = async () => {
        const response = await withTimeout(
          ai.models.generateContent({
            model: AI_MODEL,
            contents,
            config: {
              systemInstruction: RESUMIX_SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              responseSchema,
              temperature,
            },
          }),
          timeoutMs
        );
        totalTokens += response.usageMetadata?.totalTokenCount ?? 0;
        return response.text?.trim() ?? "";
      };

      try {
        return await attemptCall();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (/(503|UNAVAILABLE|high demand|overloaded)/i.test(msg)) {
          await new Promise((r) => setTimeout(r, 1200));
          return await attemptCall();
        }
        throw err;
      }
    };

    const firstRaw = await invokeOnce(prompt);
    const firstAttempt = parseAndValidate(firstRaw, zodSchema);

    if (firstAttempt.ok) {
      const latencyMs = Date.now() - startedAt;
      await logAiUsage({
        userId,
        feature,
        latencyMs,
        tokens: totalTokens,
        status: "ok",
      });
      return {
        ok: true,
        data: firstAttempt.data,
        latencyMs,
        tokens: totalTokens,
        repaired: false,
      };
    }

    // One bounded repair retry feeding exact Zod validation diagnostics back
    const repairPrompt = [
      prompt,
      "",
      "Your previous JSON output failed strict schema validation:",
      firstAttempt.issueSummary,
      "Return ONLY valid JSON matching the exact required schema.",
    ].join("\n");

    const retryRaw = await invokeOnce(repairPrompt);
    const retryAttempt = parseAndValidate(retryRaw, zodSchema);
    const latencyMs = Date.now() - startedAt;

    if (retryAttempt.ok) {
      await logAiUsage({
        userId,
        feature,
        latencyMs,
        tokens: totalTokens,
        status: "repaired",
      });
      return {
        ok: true,
        data: retryAttempt.data,
        latencyMs,
        tokens: totalTokens,
        repaired: true,
      };
    }

    await logAiUsage({
      userId,
      feature,
      latencyMs,
      tokens: totalTokens,
      status: "schema_error",
    });

    return {
      ok: false,
      error: "AI response did not match the expected format. Please retry.",
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const isTimeout =
      err instanceof Error && err.message === "AI_REQUEST_TIMEOUT";

    await logAiUsage({
      userId,
      feature,
      latencyMs,
      tokens: totalTokens,
      status: isTimeout ? "timeout" : "error",
    });

    return {
      ok: false,
      error: isTimeout
        ? "AI request timed out after 20 seconds. Please retry."
        : "AI service could not complete this request right now. Please try again shortly.",
    };
  }
}

function parseAndValidate<T>(
  rawText: string,
  zodSchema: z.ZodType<T>
): { ok: true; data: T } | { ok: false; issueSummary: string } {
  if (!rawText) {
    return { ok: false, issueSummary: "Response was empty." };
  }

  try {
    const parsed = JSON.parse(rawText) as unknown;
    const validated = zodSchema.safeParse(parsed);
    if (validated.success) {
      return { ok: true, data: validated.data };
    }
    const summary = validated.error.issues
      .slice(0, 4)
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
    return { ok: false, issueSummary: summary || "Schema mismatch." };
  } catch {
    return { ok: false, issueSummary: "Output was not valid JSON." };
  }
}

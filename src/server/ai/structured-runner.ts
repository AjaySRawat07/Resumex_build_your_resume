import "server-only";

import type { Schema } from "@google/genai";
import type { z } from "zod";
import {
  generateReply,
  type AiSystemTask,
  type InlineImagePart,
} from "./provider";
import { logAiUsage } from "@/server/ai/telemetry";

const DEFAULT_TIMEOUT_MS = 20_000;

export interface RunStructuredJsonParams<T> {
  userId: string;
  feature: string;
  prompt: string;
  inlineImage?: InlineImagePart;
  systemTask?: AiSystemTask;
  responseSchema: Schema;
  zodSchema: z.ZodType<T>;
  temperature?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export type RunStructuredJsonResult<T> =
  | { ok: true; data: T; latencyMs: number; tokens: number; repaired: boolean }
  | { ok: false; error: string; status: "timeout" | "schema_error" | "error" };

/**
 * Executes a structured JSON request with:
 * - Server-owned `systemTask` instruction selection
 * - Optional Gemini inline image part (for consented snapshot extraction)
 * - Per-provider deadlines
 * - Zod validation + 1 bounded repair retry (without injecting raw diagnostics for profile tasks)
 * - Non-blocking `AiUsageLog` telemetry (metadata only)
 */
export async function runStructuredGeminiJson<T>({
  userId,
  feature,
  prompt,
  inlineImage,
  systemTask = "resume_default",
  responseSchema,
  zodSchema,
  temperature = 0.3,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  signal,
}: RunStructuredJsonParams<T>): Promise<RunStructuredJsonResult<T>> {
  const startedAt = Date.now();
  let totalTokens = 0;

  try {
    const invokeOnce = async (contents: string) => {
      const response = await generateReply({
        contents,
        inlineImage,
        systemTask,
        schema: responseSchema,
        temperature,
        timeoutMs,
        signal,
        acceptsJson: (value) => zodSchema.safeParse(value).success,
      });
      totalTokens += response.usageMetadata?.totalTokenCount ?? 0;
      return response.text?.trim() ?? "";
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

    // One bounded repair retry. For profile tasks, never echo raw diagnostics or private values.
    const repairPrompt =
      systemTask === "resume_default"
        ? [
            prompt,
            "",
            "Your previous JSON output failed strict schema validation:",
            firstAttempt.issueSummary,
            "Return ONLY valid JSON matching the exact required schema.",
          ].join("\n")
        : [
            prompt,
            "",
            "Your previous response did not conform to the required JSON schema. Return ONLY one valid JSON object matching the exact schema with no extra keys, prose, or Markdown.",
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
      status: "schema_error",
      error: "AI response did not match the expected format. Please retry.",
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const isTimeout =
      err instanceof Error && ["AbortError", "TimeoutError"].includes(err.name);

    await logAiUsage({
      userId,
      feature,
      latencyMs,
      tokens: totalTokens,
      status: isTimeout ? "timeout" : "error",
    });

    return {
      ok: false,
      status: isTimeout ? "timeout" : "error",
      error: isTimeout
        ? "AI request timed out. Please retry."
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

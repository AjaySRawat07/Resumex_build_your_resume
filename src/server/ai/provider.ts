import "server-only";
import type { Schema } from "@google/genai";
import { AI_MODEL, getGeminiClient } from "./client";
import { RESUMIX_SYSTEM_INSTRUCTION } from "./prompts";

interface RequestOptions {
  contents: string;
  schema?: Schema;
  acceptsJson?: (value: unknown) => boolean;
  temperature: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

type Reply = { text?: string; usageMetadata?: { totalTokenCount?: number } };

function deadline(options: RequestOptions, ms: number) {
  const timeout = AbortSignal.timeout(ms);
  return options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
}

function geminiRequest(
  options: RequestOptions,
  timeoutMs = options.timeoutMs ?? 20_000
) {
  return {
    model: AI_MODEL,
    contents: options.contents,
    config: {
      systemInstruction: RESUMIX_SYSTEM_INSTRUCTION,
      temperature: options.temperature,
      abortSignal: deadline(options, timeoutMs),
      ...(options.schema && {
        responseMimeType: "application/json",
        responseSchema: options.schema,
      }),
    },
  };
}

// Prefer a second Gemini account. Only explicitly configured OpenAI
// credentials may send resume text to another provider.
function backupSettings() {
  const key = process.env.OPENAI_API_KEY?.trim();
  // Support a Google key pasted into the previous backup slot.
  const googleKey =
    process.env.GEMINI_FALLBACK_API_KEY?.trim() ||
    (key && /^(AIza|AQ\.)[a-zA-Z0-9_-]{25,}$/.test(key) ? key : undefined);
  if (googleKey && googleKey !== process.env.GEMINI_API_KEY?.trim()) {
    return { provider: "gemini" as const, key: googleKey };
  }
  const model = process.env.OPENAI_FALLBACK_MODEL?.trim();
  if (key?.startsWith("sk-") && model) {
    return { provider: "openai" as const, key, model };
  }
}

async function backup(options: RequestOptions, cause: unknown): Promise<Reply> {
  const settings = backupSettings();
  if (!settings || options.signal?.aborted) throw cause;
  if (settings.provider === "gemini") {
    const result = await getGeminiClient(settings.key).models.generateContent(
      geminiRequest(options, 12_000)
    );
    if (
      result.promptFeedback?.blockReason ||
      result.candidates?.some((c) => c.finishReason === "SAFETY") ||
      !result.text?.trim()
    )
      throw new Error("No usable Gemini backup response");
    return result;
  }
  const { key, model } = settings;
  const schema = options.schema;
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: deadline(options, 12_000),
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      store: false,
      ...(schema && { response_format: { type: "json_object" } }),
      messages: [
        {
          role: "system",
          content:
            RESUMIX_SYSTEM_INSTRUCTION +
            (schema
              ? "\nReturn a JSON object conforming to this schema.\n" +
                JSON.stringify(schema)
              : ""),
        },
        { role: "user", content: options.contents },
      ],
    }),
  });
  if (!response.ok) throw new Error("Backup provider unavailable");
  const result = await response.json();
  const text = result.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim())
    throw new Error("Empty backup response");
  return {
    text,
    usageMetadata: { totalTokenCount: result.usage?.total_tokens },
  };
}

export async function generateReply(options: RequestOptions): Promise<Reply> {
  try {
    const client = getGeminiClient();
    const args = geminiRequest(options);
    const result = await client.models.generateContent(args).catch((error) => {
      if (
        backupSettings() ||
        args.config.abortSignal.aborted ||
        error?.status !== 503
      )
        throw error;
      return client.models.generateContent(args);
    });
    if (
      result.promptFeedback?.blockReason ||
      result.candidates?.some((c) => c.finishReason === "SAFETY")
    )
      return {};
    if (backupSettings()) {
      if (!result.text?.trim()) throw new Error("Empty AI response");
      if (options.schema) {
        const parsed: unknown = JSON.parse(result.text);
        if (options.acceptsJson && !options.acceptsJson(parsed))
          throw new Error("Invalid AI response");
      }
    }
    return result;
  } catch (error) {
    return backup(options, error);
  }
}

export async function* streamReply(
  options: RequestOptions
): AsyncGenerator<Reply> {
  let started = false;
  try {
    const stream = await getGeminiClient().models.generateContentStream(
      geminiRequest(options)
    );
    for await (const part of stream) {
      if (
        part.promptFeedback?.blockReason ||
        part.candidates?.some((c) => c.finishReason === "SAFETY")
      ) {
        started = true;
        throw new Error("Response blocked");
      }
      if (part.text) started = true;
      yield part;
    }
    if (!started) throw new Error("Empty AI stream");
  } catch (error) {
    if (started) throw error;
    yield await backup(options, error);
  }
}

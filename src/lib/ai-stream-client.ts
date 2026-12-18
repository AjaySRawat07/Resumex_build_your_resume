import type { ResumeData } from "@/types/resume";
import { authenticatedFetch } from "@/lib/access";

export type AiStreamPayload =
  | {
      feature: "summary";
      resumeData: ResumeData;
      targetRole: string;
      jobDescription?: string;
    }
  | {
      feature: "bullet";
      bullet: string;
      role: string;
      tone: "impact" | "concise" | "leadership";
      jobDescription?: string;
    }
  | {
      feature: "cover_letter";
      resumeId: string;
    };

export type AiStreamResult =
  | { ok: true; text: string; aborted: boolean }
  | { ok: false; error: string };

/**
 * Streams plain text tokens from `POST /api/ai/stream` with full AbortController
 * support so users can stop any generation cleanly mid-way.
 */
export async function streamAiText(
  payload: AiStreamPayload,
  options: {
    signal?: AbortSignal;
    onChunk: (accumulated: string) => void;
  }
): Promise<AiStreamResult> {
  let accumulated = "";

  try {
    const response = await authenticatedFetch("/api/ai/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: options.signal,
    });

    if (!response.ok) {
      let errorMsg = "AI stream request failed. Please retry.";
      try {
        const json = (await response.json()) as { error?: string };
        if (json.error) errorMsg = json.error;
      } catch {
        // Ignore non-JSON error body
      }
      return { ok: false, error: errorMsg };
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (response.redirected || contentType.includes("text/html")) {
      return {
        ok: false,
        error: "Please sign in to continue using live AI streaming.",
      };
    }

    if (!response.body) {
      const fullText = (await response.text()).trim();
      options.onChunk(fullText);
      return { ok: true, text: fullText, aborted: false };
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        accumulated += decoder.decode(value, { stream: true });
        options.onChunk(accumulated);
      }
    }

    accumulated += decoder.decode();
    options.onChunk(accumulated);

    return { ok: true, text: accumulated.trim(), aborted: false };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return { ok: true, text: accumulated.trim(), aborted: true };
    }
    return {
      ok: false,
      error: "Connection interrupted while streaming. Click Retry to try again.",
    };
  }
}

import type { CopilotOperation } from "@/lib/copilot-ops";
import { authenticatedFetch } from "@/lib/access";
import type { CopilotHistoryTurn } from "@/server/ai/copilot-prompts";
import type { ResumeData, ResumeDesignConfig } from "@/types/resume";

export interface CopilotStreamRequest {
  command: string;
  resumeData: ResumeData;
  designConfig: ResumeDesignConfig;
  jobDescription?: string;
  turnCount: number;
  history: CopilotHistoryTurn[];
}

export type CopilotStreamResult =
  | {
      ok: true;
      explanation: string;
      operations: CopilotOperation[];
      rejectedCount: number;
      aborted: boolean;
    }
  | { ok: false; error: string };

/**
 * Streams NDJSON events from `POST /api/ai/copilot`:
 * - `explanation_delta`: progressive explanation tokens
 * - `operations`: strictly Zod-validated typed edit operations
 * - `error`: sanitized server error message
 */
export async function streamCopilotResponse(
  payload: CopilotStreamRequest,
  options: {
    signal?: AbortSignal;
    onExplanationDelta: (accumulatedExplanation: string) => void;
    onOperations?: (ops: CopilotOperation[], rejectedCount: number) => void;
  }
): Promise<CopilotStreamResult> {
  let explanation = "";
  let operations: CopilotOperation[] = [];
  let rejectedCount = 0;

  try {
    const response = await authenticatedFetch("/api/ai/copilot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: options.signal,
    });

    if (!response.ok) {
      let errorMsg = "Copilot request failed. Please retry.";
      try {
        const json = (await response.json()) as { error?: string };
        if (json.error) errorMsg = json.error;
      } catch {
        // Ignore non-JSON body
      }
      return { ok: false, error: errorMsg };
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (response.redirected || contentType.includes("text/html")) {
      return {
        ok: false,
        error: "Please sign in to use Resumix Copilot.",
      };
    }

    if (!response.body) {
      return {
        ok: false,
        error: "Empty Copilot stream response. Please retry.",
      };
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    const processLine = (line: string): string | null => {
      const trimmed = line.trim();
      if (!trimmed) return null;
      try {
        const event = JSON.parse(trimmed) as {
          type?: string;
          text?: string;
          operations?: CopilotOperation[];
          rejectedCount?: number;
          error?: string;
        };
        if (event.type === "explanation_delta" && typeof event.text === "string") {
          explanation += event.text;
          options.onExplanationDelta(explanation);
        } else if (event.type === "operations" && Array.isArray(event.operations)) {
          operations = event.operations;
          rejectedCount = event.rejectedCount ?? 0;
          options.onOperations?.(operations, rejectedCount);
        } else if (event.type === "error" && typeof event.error === "string") {
          return event.error;
        }
      } catch {
        // Ignore malformed NDJSON fragment
      }
      return null;
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const streamErr = processLine(line);
          if (streamErr) {
            return { ok: false, error: streamErr };
          }
        }
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) {
      const streamErr = processLine(buffer);
      if (streamErr) {
        return { ok: false, error: streamErr };
      }
    }

    return {
      ok: true,
      explanation: explanation.trim(),
      operations,
      rejectedCount,
      aborted: false,
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        ok: true,
        explanation: explanation.trim(),
        operations,
        rejectedCount,
        aborted: true,
      };
    }
    return {
      ok: false,
      error: "Connection interrupted while streaming Copilot. Please retry.",
    };
  }
}

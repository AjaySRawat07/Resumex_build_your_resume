import "server-only";
import { GoogleGenAI } from "@google/genai";

/**
 * Active Gemini Flash model ID. Defaults to `gemini-3.5-flash-lite` (Google's
 * recommended successor after `gemini-2.5-flash` retirement for new keys) and
 * can be overridden via `GEMINI_MODEL` in server env vars.
 */
export const AI_MODEL =
  process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

let cachedGeminiClient: GoogleGenAI | null = null;

/**
 * Cache only the primary client. A backup request must use its own key.
 */
export function getGeminiClient(backupKey?: string): GoogleGenAI {
  if (backupKey) return new GoogleGenAI({ apiKey: backupKey });
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "Missing GEMINI_API_KEY environment variable. Add it to .env.local."
    );
  }

  if (!cachedGeminiClient) {
    cachedGeminiClient = new GoogleGenAI({ apiKey });
  }

  return cachedGeminiClient;
}

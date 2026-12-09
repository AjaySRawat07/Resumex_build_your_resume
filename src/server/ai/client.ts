import "server-only";
import { GoogleGenAI } from "@google/genai";

export const AI_MODEL = "gemini-2.5-flash" as const;

let cachedGeminiClient: GoogleGenAI | null = null;

/**
 * Returns the server-only Google GenAI client initialized with `GEMINI_API_KEY`.
 */
export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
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

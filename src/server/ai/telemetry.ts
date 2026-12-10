import "server-only";

import { USER_DAILY_AI_LIMIT } from "@/server/ai/rateLimit";
import { prisma } from "@/server/db/prisma";

export type AiCallStatus =
  | "ok"
  | "repaired"
  | "schema_error"
  | "timeout"
  | "rate_limited"
  | "aborted"
  | "error";

export interface LogAiUsageParams {
  userId: string;
  feature: string;
  latencyMs: number;
  tokens?: number;
  status: AiCallStatus;
}

/**
 * Persists lightweight AI call telemetry into `AiUsageLog`.
 * Strictly logs metadata only — never resume text, job descriptions, or prompts.
 */
export async function logAiUsage({
  userId,
  feature,
  latencyMs,
  tokens = 0,
  status,
}: LogAiUsageParams): Promise<void> {
  try {
    await prisma.aiUsageLog.create({
      data: {
        userId,
        action: feature,
        tokens: Math.max(0, Math.round(tokens)),
        latencyMs: Math.max(0, Math.round(latencyMs)),
        status,
      },
    });
  } catch {
    // Telemetry write failure must never break user-facing AI responses
  }
}

export interface AiQuotaSnapshot {
  limit: number;
  used: number;
  remaining: number;
}

/**
 * Counts successful AI calls in the trailing 24 hours so UI usage meters
 * display truthful remaining allowance ("N free AI actions left today").
 */
export async function getUserAiQuotaSnapshot(
  userId: string
): Promise<AiQuotaSnapshot> {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const used = await prisma.aiUsageLog.count({
      where: {
        userId,
        createdAt: { gte: since },
        status: { in: ["ok", "repaired"] },
      },
    });
    const remaining = Math.max(0, USER_DAILY_AI_LIMIT - used);
    return {
      limit: USER_DAILY_AI_LIMIT,
      used,
      remaining,
    };
  } catch {
    return {
      limit: USER_DAILY_AI_LIMIT,
      used: 0,
      remaining: USER_DAILY_AI_LIMIT,
    };
  }
}

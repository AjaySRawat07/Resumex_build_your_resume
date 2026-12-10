import "server-only";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { prisma } from "@/server/db/prisma";

export const GUEST_HOURLY_SCAN_LIMIT = 5;
const GUEST_WINDOW_MS = 60 * 60 * 1000;
export const USER_DAILY_AI_LIMIT = 25;

// Cached Upstash Redis limiters (active only when env credentials exist)
const globalRateLimitState = globalThis as unknown as {
  resumixGuestScanHits?: Map<string, number[]>;
  upstashGuestLimiter?: Ratelimit;
  upstashUserLimiter?: Ratelimit;
};

const guestScanHits =
  globalRateLimitState.resumixGuestScanHits ?? new Map<string, number[]>();
if (!globalRateLimitState.resumixGuestScanHits) {
  globalRateLimitState.resumixGuestScanHits = guestScanHits;
}

function getUpstashLimiters(): {
  guestLimiter: Ratelimit;
  userLimiter: Ratelimit;
} | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  if (
    !globalRateLimitState.upstashGuestLimiter ||
    !globalRateLimitState.upstashUserLimiter
  ) {
    const redis = new Redis({ url, token });
    globalRateLimitState.upstashGuestLimiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(GUEST_HOURLY_SCAN_LIMIT, "1 h"),
      prefix: "resumix:rl:guest",
      analytics: false,
    });
    globalRateLimitState.upstashUserLimiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(USER_DAILY_AI_LIMIT, "24 h"),
      prefix: "resumix:rl:user",
      analytics: false,
    });
  }

  return {
    guestLimiter: globalRateLimitState.upstashGuestLimiter,
    userLimiter: globalRateLimitState.upstashUserLimiter,
  };
}

export function extractClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "anonymous-guest";
}

function checkMemoryGuestLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const windowStart = now - GUEST_WINDOW_MS;

  if (guestScanHits.size > 500) {
    for (const [key, timestamps] of guestScanHits.entries()) {
      const recent = timestamps.filter((t) => t > windowStart);
      if (recent.length === 0) {
        guestScanHits.delete(key);
      } else {
        guestScanHits.set(key, recent);
      }
    }
  }

  const hits = (guestScanHits.get(ip) ?? []).filter((t) => t > windowStart);
  if (hits.length >= GUEST_HOURLY_SCAN_LIMIT) {
    const oldestHit = hits[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestHit + GUEST_WINDOW_MS - now) / 1000)
    );
    guestScanHits.set(ip, hits);
    return { allowed: false, retryAfterSeconds };
  }

  hits.push(now);
  guestScanHits.set(ip, hits);
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Enforces the guest hourly rate limit (5 scans/hr per IP) using Upstash Redis
 * when configured, gracefully falling back to in-memory sliding window tracking.
 */
export async function enforceGuestScanRateLimit(
  request: Request
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const ip = extractClientIp(request);
  const upstash = getUpstashLimiters();

  if (upstash) {
    try {
      const res = await upstash.guestLimiter.limit(ip);
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((res.reset - Date.now()) / 1000)
      );
      return {
        allowed: res.success,
        retryAfterSeconds: res.success ? 0 : retryAfterSeconds,
      };
    } catch {
      // Fallback transparently if Redis is temporarily unreachable
    }
  }

  return checkMemoryGuestLimit(ip);
}

/**
 * Enforces the signed-in 24-hour AI quota (25 calls/day per user) using
 * Upstash Redis when configured, falling back cleanly to Prisma `AiUsageLog`.
 */
export async function enforceAuthenticatedAiQuota(
  userId: string
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const upstash = getUpstashLimiters();

  if (upstash) {
    try {
      const res = await upstash.userLimiter.limit(userId);
      if (!res.success) {
        const retryAfterSeconds = Math.max(
          60,
          Math.ceil((res.reset - Date.now()) / 1000)
        );
        return { allowed: false, retryAfterSeconds };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    } catch {
      // Fallback transparently to Prisma usage log count
    }
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const usedCount = await prisma.aiUsageLog.count({
    where: {
      userId,
      createdAt: { gte: since },
      status: { in: ["ok", "repaired"] },
    },
  });

  if (usedCount >= USER_DAILY_AI_LIMIT) {
    return { allowed: false, retryAfterSeconds: 3600 };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

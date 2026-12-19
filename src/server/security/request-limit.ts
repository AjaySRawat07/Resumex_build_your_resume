import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Bound bursts before multipart parsing or redirects. The daily AI quota is separate.
const local = new Map<string, { reset: number; count: number }>();
const limiters = new Map<number, Ratelimit>();

export async function retryAfter(key: string, limit = 30) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const now = Date.now();
  if (url && token) {
    const limiter = limiters.get(limit) ?? new Ratelimit({
      redis: new Redis({ url, token }),
      prefix: "resumix:requests",
      limiter: Ratelimit.slidingWindow(limit, "1 m"),
    });
    limiters.set(limit, limiter);
    const result = await limiter.limit(key);
    return result.success
      ? 0
      : Math.max(1, Math.ceil((result.reset - now) / 1000));
  }
  if (local.size > 1000) {
    for (const [id, entry] of local) if (entry.reset <= now) local.delete(id);
  }
  let entry = local.get(key);
  if (!entry || entry.reset <= now) {
    entry = { reset: now + 60000, count: 0 };
    local.set(key, entry);
  }
  return ++entry.count > limit ? Math.ceil((entry.reset - now) / 1000) : 0;
}
